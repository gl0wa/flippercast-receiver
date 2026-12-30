package org.flippercast.tv;

import org.junit.Test;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import static java.nio.charset.StandardCharsets.US_ASCII;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.junit.Assert.*;

public class EspReaderTest {
    private static final InetAddress HOST = InetAddress.getLoopbackAddress();
    private static final Bridge.Stream STREAM = new Bridge.Stream(HOST, "/media/test", "owner");

    private interface Reply { void write(OutputStream out) throws Exception; }

    private static final class Server implements AutoCloseable {
        final ServerSocket listener = new ServerSocket(0, 1, HOST);
        final List<Long> requests = new ArrayList<>();
        final EspReader reader;
        final FutureTask<Void> serving;
        int binds;

        Server(Reply... replies) throws IOException {
            listener.setSoTimeout(3000);
            reader = new EspReader(socket -> {
                assertFalse(socket.isConnected());
                binds++;
            }, STREAM, listener.getLocalPort());
            serving = new FutureTask<>(() -> {
                for (Reply reply : replies) {
                    try (Socket client = listener.accept()) {
                        client.setSoTimeout(3000);
                        InputStream in = client.getInputStream();
                        assertEquals("GET /media/test HTTP/1.1", LanServer.line(in));
                        Map<String,String> headers = LanServer.readHeaders(in);
                        assertEquals(HOST.getHostAddress() + ":" + listener.getLocalPort(), headers.get("host"));
                        assertEquals("close", headers.get("connection"));
                        String range = headers.get("range");
                        assertTrue(range.matches("bytes=[0-9]+-"));
                        requests.add(Long.parseLong(range.substring(6, range.length() - 1)));
                        reply.write(client.getOutputStream());
                    }
                }
                return null;
            });
            new Thread(serving, "test-esp").start();
        }

        void verify(Long... offsets) throws Exception {
            serving.get(4, SECONDS);
            assertEquals(Arrays.asList(offsets), requests);
            assertEquals(offsets.length, binds);
        }

        @Override public void close() throws IOException {
            listener.close();
            reader.close();
        }
    }

    private static String header(int offset, int size) {
        return "HTTP/1.1 206 Partial Content\r\nContent-Range: bytes " + offset + "-" + (size - 1) +
                "/" + size + "\r\nContent-Length: " + (size - offset) + "\r\n";
    }

    private static Reply text(String response) {
        return out -> out.write(response.getBytes(US_ASCII));
    }

    private static byte[] read(EspReader reader, int offset, int count) throws IOException {
        byte[] result = new byte[count + 2];
        int copied = 0;
        while (copied < count) {
            int n = reader.readAt(offset + copied, result, 1 + copied, count - copied);
            assertTrue(n > 0);
            copied += n;
        }
        assertEquals(0, result[0]);
        assertEquals(0, result[count + 1]);
        return Arrays.copyOfRange(result, 1, count + 1);
    }

    @Test(timeout = 6000) public void uartFragmentsReachDecoderBeforeNextChunk() throws Exception {
        byte[] data = new byte[475 * 8]; // 100 ms of transport per chunk at 38 kbit/s
        new Random(1).nextBytes(data);
        CountDownLatch consumed = new CountDownLatch(1);
        try (Server server = new Server(out -> {
            text(header(0, data.length) + "\r\n").write(out);
            for (int i = 0; i < data.length; i += 475) {
                out.write(data, i, 475);
                if (i == 0) assertTrue(consumed.await(2, SECONDS));
                Thread.sleep(100);
            }
        })) {
            EspReader reader = server.reader;
            reader.open(0);
            byte[] buffer = new byte[65536];
            int n = reader.readAt(0, buffer, 0, buffer.length);
            consumed.countDown();
            assertTrue(n > 0 && n <= 475);
            assertArrayEquals(Arrays.copyOf(data, n), Arrays.copyOf(buffer, n));
            // 100 ms of 24 kbit/s audio per decoder request, out of phase with UART chunks.
            while (n < data.length) {
                int count = Math.min(300, data.length - n);
                assertEquals(count, reader.readAt(n, buffer, 0, count));
                assertArrayEquals(Arrays.copyOfRange(data, n, n + count), Arrays.copyOf(buffer, count));
                n += count;
            }
            assertEquals(-1, reader.readAt(data.length, buffer, 0, 1));
            assertEquals(0, reader.readAt(data.length, buffer, 0, 0));
            server.verify(0L);
        }
    }

    @Test public void rewindsAcrossWrapStayLocalAndDistantSeeksUseExactRanges() throws Exception {
        byte[] data = new byte[100000];
        new Random(2).nextBytes(data);
        try (Server server = new Server(out -> {
            text(header(0, data.length) + "\r\n").write(out);
            out.write(data, 0, 80000);
        }, out -> {
            text(header(93013, data.length) + "\r\n").write(out);
            out.write(data, 93013, data.length - 93013);
        }, out -> {
            text(header(37, data.length) + "\r\n").write(out);
            out.write(data, 37, 512);
        })) {
            EspReader reader = server.reader;
            reader.open(0);
            assertEquals(data.length, reader.size());
            assertArrayEquals(Arrays.copyOf(data, 80000), read(reader, 0, 80000));
            byte[] frame = new byte[144];
            assertEquals(144, reader.readAt(65535, frame, 0, frame.length));
            assertArrayEquals(Arrays.copyOfRange(data, 65535, 65535 + 144), frame);
            Random random = new Random(3);
            for (int i = 0; i < 50; i++) {
                int offset = 15000 + random.nextInt(61000);
                assertArrayEquals(Arrays.copyOfRange(data, offset, offset + 4000), read(reader, offset, 4000));
            }
            assertArrayEquals(Arrays.copyOfRange(data, 93013, data.length), read(reader, 93013, data.length - 93013));
            assertArrayEquals(Arrays.copyOfRange(data, 37, 549), read(reader, 37, 512));
            server.verify(0L, 93013L, 37L);
        }
    }

    @Test public void malformedExpiredOrTruncatedHeadersFailOpen() throws Exception {
        String valid = header(0, 8);
        for (String bad : List.of("HTTP/1.1 404 Not Found\r\n", "HTTP/1.1 416 Range Not Satisfiable\r\n",
                valid.replace("206", "200"), valid.replace("0-7", "1-7"), valid.replace("0-7", "0-6"),
                valid.replace("Length: 8", "Length: 7"), valid + "content-LENGTH: 8\r\n",
                valid + "Transfer-Encoding: chunked\r\n", valid + "Content-Encoding: gzip\r\n",
                valid + "No colon\r\n", header(0, 536870913), "HTTP/1.1 206 Partial")) {
            try (Server server = new Server(text(bad + "\r\n"))) {
                assertThrows(IOException.class, () -> server.reader.open(0));
                assertEquals(-1, server.reader.size());
                server.verify(0L);
            }
        }
    }

    @Test public void failedSeekCannotReusePreviousBodyOrChangeLength() throws Exception {
        try (Server server = new Server(text(header(0, 100000) + "\r\nab"),
                text(header(90000, 100001) + "\r\n"), text(header(2, 100000) + "\r\ncd"))) {
            EspReader reader = server.reader;
            reader.open(0);
            assertArrayEquals("ab".getBytes(US_ASCII), read(reader, 0, 2));
            assertThrows(IOException.class, () -> read(reader, 90000, 1));
            assertEquals(100000, reader.size());
            assertArrayEquals("cd".getBytes(US_ASCII), read(reader, 2, 2));
            assertThrows(EOFException.class, () -> read(reader, 4, 1));
            server.verify(0L, 90000L, 2L);
        }
    }

    @Test(timeout = 5000) public void closeInterruptsStalledBody() throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        try (Server server = new Server(out -> {
            text(header(0, 8) + "\r\n").write(out);
            done.await(3, SECONDS);
        })) {
            EspReader reader = server.reader;
            reader.open(0);
            CountDownLatch started = new CountDownLatch(1);
            FutureTask<Integer> blocked = new FutureTask<>(() -> {
                started.countDown();
                try { return reader.readAt(0, new byte[1], 0, 1); }
                catch (IOException stopped) { return -1; }
            });
            new Thread(blocked).start();
            assertTrue(started.await(1, SECONDS));
            reader.close();
            assertEquals(-1, (int) blocked.get(1, SECONDS));
            done.countDown();
            assertThrows(IOException.class, () -> reader.open(0));
            server.verify(0L);
        } finally { done.countDown(); }
    }
}
