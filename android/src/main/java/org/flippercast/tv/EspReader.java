package org.flippercast.tv;

import java.io.*;
import java.net.*;
import static java.nio.charset.StandardCharsets.US_ASCII;

/** Single-client ESP transport. Reads are serialized, but close must interrupt a blocked read. */
final class EspReader implements Closeable {
    interface Bind { void socket(Socket socket) throws IOException; }

    private final Bind bind;
    private final Bridge.Stream stream;
    private final int port;
    private volatile Socket socket;
    private volatile boolean closed;
    private volatile long size = -1;
    private InputStream input;

    // Extractor probes can revisit bytes already evicted from the S2's 16 KiB window.
    // Keep [first, end) locally, with the live HTTP body positioned at end.
    private final byte[] window = new byte[64 * 1024];
    private long first, end;

    EspReader(Bind bind, Bridge.Stream stream, int port) {
        this.bind = bind;
        this.stream = stream;
        this.port = port;
    }

    long size() { return size; }

    synchronized void open(long offset) throws IOException {
        if (closed || offset < 0 || (size >= 0 && offset >= size)) throw new IOException("Invalid offset");
        input = null;
        if (socket != null) socket.close();
        Socket next = new Socket(Proxy.NO_PROXY);
        socket = next;
        try {
            if (closed) throw new IOException("Stopped");
            bind.socket(next);
            next.connect(new InetSocketAddress(stream.peer(), port), 3500);
            next.setSoTimeout(12000);
            next.getOutputStream().write(("GET " + stream.path() + " HTTP/1.1\r\nHost: " +
                    stream.peer().getHostAddress() + ":" + port + "\r\nRange: bytes=" + offset +
                    "-\r\nConnection: close\r\n\r\n").getBytes(US_ASCII));
            InputStream response = new BufferedInputStream(next.getInputStream());
            long length = EspSource.verifyRange(LanServer.line(response), LanServer.readHeaders(response), offset);
            if (size != -1 && length != size) throw new IOException("Length changed");
            if (closed) throw new IOException("Stopped");
            size = length;
            first = end = offset;
            input = response;
        } catch (IllegalArgumentException malformed) {
            throw new IOException("Invalid response", malformed);
        } finally {
            if (input == null) next.close();
        }
    }

    synchronized int readAt(long offset, byte[] bytes, int start, int count) throws IOException {
        if (count == 0) return 0;
        if (closed || offset < 0 || offset >= size) return -1;
        // Small MP3 headers and frames can straddle packets or the ring boundary.
        // Fill those reads, but don't wait seconds to fill a large decoder buffer.
        int wanted = (int) Math.min(count, size - offset);
        int copied = 0;
        do {
            int n = readSome(offset + copied, bytes, start + copied, wanted - copied);
            if (n < 0) return -1;
            copied += n;
        } while (wanted <= 1024 && copied < wanted);
        return copied;
    }

    private int readSome(long offset, byte[] bytes, int start, int count) throws IOException {
        if (closed) return -1;
        if (offset < first || offset > end || (offset == end && input == null)) open(offset);
        int index = (int) (offset % window.length);
        if (offset == end) {
            int limit = (int) Math.min(size - end, window.length - index);
            try {
                int n = input.read(window, index, limit);
                if (closed) return -1;
                if (n < 0) throw new EOFException("Short ESP range");
                end += n;
                first = Math.max(first, end - window.length);
            } catch (IOException failure) {
                input = null;
                socket.close();
                throw failure;
            }
        }
        int n = (int) Math.min(Math.min(count, window.length - index), end - offset);
        System.arraycopy(window, index, bytes, start, n);
        return n;
    }

    @Override public void close() throws IOException {
        closed = true;
        Socket connection = socket;
        if (connection != null) connection.close();
    }
}
