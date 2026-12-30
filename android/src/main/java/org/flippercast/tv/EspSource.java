package org.flippercast.tv;

import android.media.MediaDataSource;
import android.net.Network;
import java.io.*;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Range requests on the confirmed LAN only. Never hand a URL to a system player. */
final class EspSource extends MediaDataSource {
    private final EspReader reader;

    EspSource(Network network, Bridge.Stream stream) {
        reader = new EspReader(network::bindSocket, stream, 8788);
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

    void open(long offset) throws IOException { reader.open(offset); }

    @Override public int readAt(long offset, byte[] bytes, int start, int count) throws IOException {
        return reader.readAt(offset, bytes, start, count);
    }

    @Override public long getSize() { return reader.size(); }
    @Override public void close() throws IOException { reader.close(); }
}
