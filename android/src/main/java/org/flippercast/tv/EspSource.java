package org.flippercast.tv;

import android.media.MediaDataSource;
import android.net.Network;
import java.io.*;
import java.net.*;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import static java.nio.charset.StandardCharsets.US_ASCII;

/** Range requests on the confirmed LAN only. Never hand a URL to a system player. */
final class EspSource extends MediaDataSource {
    private final Network network;
    private final Bridge.Stream stream;
    private volatile Socket socket;
    private InputStream input;
    private volatile boolean closed;
    private long position;
    private long size = -1;

    EspSource(Network network, Bridge.Stream stream) {
        this.network = network;
        this.stream = stream;
    }

    static long verifyRange(String status, Map<String,String> headers, long offset) throws IOException {
        Matcher range = Pattern.compile("bytes ([0-9]{1,10})-([0-9]{1,10})/([0-9]{1,10})")
                .matcher(headers.getOrDefault("content-range", ""));
        if (!status.matches("HTTP/1\\.[01] 206 .*") || !range.matches() ||
                headers.containsKey("transfer-encoding") || headers.containsKey("content-encoding"))
            throw new IOException("Expected a byte range");
        long length = Long.parseLong(range.group(3));
        if (Long.parseLong(range.group(1)) != offset || Long.parseLong(range.group(2)) != length - 1
                || length <= offset || length > 512L * 1024 * 1024
                || !Long.toString(length - offset).equals(headers.get("content-length")))
            throw new IOException("Invalid byte range");
        return length;
    }

    void open(long offset) throws IOException {
        if (socket != null) socket.close();
        Socket next = new Socket(Proxy.NO_PROXY);
        socket = next;
        try {
            if (closed) throw new IOException("Stopped");
            network.bindSocket(next);
            next.connect(new InetSocketAddress(stream.peer(), 8788), 3500);
            next.setSoTimeout(12000);
            next.getOutputStream().write(("GET " + stream.path() + " HTTP/1.1\r\nHost: " +
                    stream.peer().getHostAddress() + ":8788\r\nRange: bytes=" + offset +
                    "-\r\nConnection: close\r\n\r\n").getBytes(US_ASCII));
            InputStream response = new BufferedInputStream(next.getInputStream(), 32768);
            long length = verifyRange(LanServer.line(response), LanServer.readHeaders(response), offset);
            if (size != -1 && length != size) throw new IOException("Length changed");
            size = length;
            input = response;
            position = offset;
        } catch (IllegalArgumentException malformed) {
            next.close();
            throw new IOException("Invalid response");
        } catch (IOException e) {
            next.close();
            throw e;
        }
    }

    @Override public synchronized int readAt(long offset, byte[] bytes, int start, int count) throws IOException {
        if (closed || offset < 0 || offset >= size) return -1;
        if (offset != position) open(offset);
        int n = input.read(bytes, start, (int) Math.min(count, size - position));
        if (n < 0) throw new EOFException();
        position += n;
        return n;
    }

    @Override public long getSize() { return size; }
    @Override public void close() throws IOException {
        closed = true;
        Socket connection = socket;
        if (connection != null) connection.close();
    }
}
