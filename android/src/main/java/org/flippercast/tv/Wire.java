package org.flippercast.tv;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import com.google.gson.Strictness;
import com.google.gson.stream.JsonReader;
import com.google.gson.stream.JsonToken;

import java.io.IOException;
import java.io.StringReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

final class Wire {
    static final Gson JSON = new Gson().newBuilder().serializeNulls().create();
    private static final List<String> KEYS = Arrays.asList("up", "down", "left", "right", "ok",
            "back", "play", "pause", "playpause", "next", "previous");

    static JsonObject parse(String body) throws IOException {
        try (JsonReader reader = new JsonReader(new StringReader(body))) {
            reader.setStrictness(Strictness.STRICT);
            JsonElement value = read(reader, 0);
            check(value.isJsonObject() && reader.peek() == JsonToken.END_DOCUMENT);
            return value.getAsJsonObject();
        }
    }

    // Reject duplicate fields and excessive nesting before constructing an untrusted tree.
    private static JsonElement read(JsonReader reader, int depth) throws IOException {
        check(depth <= 24);
        switch (reader.peek()) {
            case BEGIN_OBJECT:
                reader.beginObject();
                JsonObject result = new JsonObject();
                while (reader.hasNext()) {
                    String name = reader.nextName();
                    check(!result.has(name) && result.size() < 256);
                    result.add(name, read(reader, depth + 1));
                }
                reader.endObject();
                return result;
            case BEGIN_ARRAY:
                reader.beginArray();
                JsonArray array = new JsonArray();
                while (reader.hasNext()) {
                    check(array.size() < 512);
                    array.add(read(reader, depth + 1));
                }
                reader.endArray();
                return array;
            case NUMBER:
                String number = reader.nextString();
                check(number.length() <= 32);
                BigDecimal value = new BigDecimal(number);
                check(Math.abs((long) value.scale()) <= 64);
                return new JsonPrimitive(value);
            case STRING: return new JsonPrimitive(reader.nextString());
            case BOOLEAN: return new JsonPrimitive(reader.nextBoolean());
            case NULL:
                reader.nextNull();
                return JsonNull.INSTANCE;
            default: throw new IllegalArgumentException();
        }
    }

    static void check(boolean valid) {
        if (!valid) throw new IllegalArgumentException();
    }

    static String string(JsonObject object, String field) {
        JsonElement element = object.get(field);
        check(element instanceof JsonPrimitive && element.getAsJsonPrimitive().isString());
        return element.getAsString();
    }

    static void integer(JsonElement value, long min, long max) {
        check(value instanceof JsonPrimitive && value.getAsJsonPrimitive().isNumber());
        long n = value.getAsBigDecimal().longValueExact();
        check(n >= min && n <= max);
    }

    static JsonArray array(JsonElement e) {
        check(e instanceof JsonArray);
        return e.getAsJsonArray();
    }

    static void validateMessage(JsonObject event) {
        integer(event.get("v"), 1, 1);
        String type = string(event, "type");
        switch (type) {
            case "input":
                check(event.size() == 3 && KEYS.contains(string(event, "key")));
                break;
            case "package":
            case "catalog":
                int max = type.equals("package") ? 16 : 256;
                if (event.has("raw")) {
                    check(event.size() == 3 && string(event, "raw").getBytes(StandardCharsets.UTF_8).length <= max * 1024);
                    break;
                }
                JsonElement data = event.get(type);
                check(event.size() == 3 && data instanceof JsonObject);
                check(data.toString().getBytes(StandardCharsets.UTF_8).length <= max * 1024);
                break;
            case "pad":
                check(event.size() == 6 && event.get("connected") instanceof JsonPrimitive
                        && event.getAsJsonPrimitive("connected").isBoolean());
                integer(event.get("player"), 1, 4);
                integer(event.get("buttons"), 0, 0xffffffffL);
                JsonArray axes = array(event.get("axes"));
                check(axes.size() == 4);
                for (JsonElement axis : axes) integer(axis, -1000, 1000);
                break;
            case "capabilities":
                check(event.size() == 3 && event.get(type) instanceof JsonObject);
                JsonObject caps = event.getAsJsonObject(type);
                check(caps.size() == 6 && "local".equals(string(caps,"mode"))
                        && string(caps,"board").matches("esp32(-s2|-s3|-c3)?"));
                for (String version : Arrays.asList("schemaVersion","runtime","sdk"))
                    check("1.0.0".equals(string(caps, version)));
                JsonArray grants = array(caps.get("permissions"));
                check(grants.size() <= 4);
                for (JsonElement grant : grants) check(grant instanceof JsonPrimitive &&
                        Arrays.asList("signal.wifi","signal.subghz","controller.input","player.sd")
                            .contains(grant.getAsString()));
                break;
            case "status":
                check(event.size() == 3 && string(event, "ble").matches("[ -~]{1,40}"));
                break;
            case "tracks":
                JsonArray tracks = array(event.get("tracks"));
                check(event.size() == 3 && tracks.size() == 1 && tracks.get(0) instanceof JsonObject);
                JsonObject selected = tracks.get(0).getAsJsonObject();
                check(selected.size() == 2 && "selected".equals(string(selected, "id"))
                        && string(selected, "title").length() <= 160);
                break;
            case "signal":
                if ("subghz".equals(string(event, "band"))) {
                    check(event.size() == (event.has("ms") ? 6 : 5));
                    integer(event.get("frequency"), 1, 999999999);
                    integer(event.get("rssi"), -140, 0);
                    if (event.has("ms")) integer(event.get("ms"), 0, 0xffffffffL);
                    break;
                }
                check(event.size() == 5 && "wifi".equals(string(event, "band")));
                integer(event.get("ms"), 0, 0xffffffffL);
                JsonArray channels = array(event.get("channels"));
                check(channels.size() <= 14);
                for (JsonElement entry : channels) {
                    JsonArray row = array(entry);
                    check(row.size() == 3);
                    integer(row.get(0), 1, 14);
                    integer(row.get(1), 0, 65535);
                    integer(row.get(2), -127, 0);
                }
                break;
            default: throw new IllegalArgumentException();
        }
    }
}
