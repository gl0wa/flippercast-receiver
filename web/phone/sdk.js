// FlipperCast SDK. Generated from src/sdk.js and schemas/ by scripts/build.js. See THIRD_PARTY.txt.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    var objectPrototype = Object.prototype;
    var hasOwnProperty = objectPrototype.hasOwnProperty;
    module.exports = function equal2(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal2(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== objectPrototype.valueOf && typeof a.valueOf == "function" && typeof b.valueOf == "function") return a.valueOf() === b.valueOf();
        if (a.toString !== objectPrototype.toString && typeof a.toString == "function" && typeof b.toString == "function") return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal2(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal2 = require_fast_deep_equal();
    equal2.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal2;
  }
});

// dist/validators.cjs
var require_validators = __commonJS({
  "dist/validators.cjs"(exports) {
    "use strict";
    exports.manifest = validate20;
    var schema31 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/manifest.json", "title": "FlipperCast manifest 1.0.0", "type": "object", "additionalProperties": false, "required": ["schemaVersion", "id", "version", "name", "description", "author", "source", "license", "category", "artwork", "entry", "runtime", "sdk", "boards", "modes", "permissions"], "properties": { "schemaVersion": { "const": "1.0.0" }, "id": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id" }, "version": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version" }, "name": { "type": "string", "minLength": 1, "maxLength": 64, "pattern": "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, "description": { "type": "string", "minLength": 1, "maxLength": 280, "pattern": "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, "author": { "type": "string", "minLength": 1, "maxLength": 80, "pattern": "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, "source": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source" }, "license": { "type": "string", "minLength": 1, "maxLength": 64, "pattern": "^[a-zA-Z0-9][a-zA-Z0-9.+-]*$" }, "category": { "enum": ["games", "tools", "media", "education"] }, "artwork": { "type": "object", "additionalProperties": false, "required": ["glyph", "color"], "properties": { "glyph": { "type": "string", "minLength": 1, "maxLength": 4, "pattern": "^[A-Z0-9]+$" }, "color": { "type": "string", "minLength": 1, "maxLength": 7, "pattern": "^#[a-fA-F0-9]{6}$" } } }, "entry": { "const": "main" }, "runtime": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range" }, "sdk": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range" }, "boards": { "type": "array", "minItems": 1, "maxItems": 16, "uniqueItems": true, "items": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board" }, "if": { "contains": { "const": "any" } }, "then": { "maxItems": 1 } }, "modes": { "type": "array", "minItems": 1, "maxItems": 2, "uniqueItems": true, "items": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/mode" } }, "permissions": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions" }, "extensions": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/extensions" } } };
    var schema39 = { "enum": ["local", "hybrid"] };
    var schema40 = { "type": "array", "minItems": 0, "maxItems": 4, "uniqueItems": true, "items": { "enum": ["signal.wifi", "signal.subghz", "player.sd", "controller.input"] } };
    var func0 = Object.prototype.hasOwnProperty;
    var func79 = require_ucs2length().default;
    var func27 = require_equal().default;
    var pattern4 = new RegExp("^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$", "u");
    var pattern5 = new RegExp("^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$", "u");
    var pattern6 = new RegExp("^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$", "u");
    var pattern9 = new RegExp("^https://[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)+/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$", "u");
    var pattern10 = new RegExp("^[a-zA-Z0-9][a-zA-Z0-9.+-]*$", "u");
    var pattern11 = new RegExp("^[A-Z0-9]+$", "u");
    var pattern12 = new RegExp("^#[a-fA-F0-9]{6}$", "u");
    var pattern13 = new RegExp("^\\^[1-9][0-9]{0,4}\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$", "u");
    var pattern15 = new RegExp("^[a-z][a-z0-9-]*$", "u");
    function validate22(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate22.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate22.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate22.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate22.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate22.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate22.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate22.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate22.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate22.errors = vErrors;
      return errors === 0;
    }
    validate22.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    function validate20(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate20.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing0 = "schemaVersion") || (data.id === void 0 || !func0.call(data, "id")) && (missing0 = "id") || (data.version === void 0 || !func0.call(data, "version")) && (missing0 = "version") || (data.name === void 0 || !func0.call(data, "name")) && (missing0 = "name") || (data.description === void 0 || !func0.call(data, "description")) && (missing0 = "description") || (data.author === void 0 || !func0.call(data, "author")) && (missing0 = "author") || (data.source === void 0 || !func0.call(data, "source")) && (missing0 = "source") || (data.license === void 0 || !func0.call(data, "license")) && (missing0 = "license") || (data.category === void 0 || !func0.call(data, "category")) && (missing0 = "category") || (data.artwork === void 0 || !func0.call(data, "artwork")) && (missing0 = "artwork") || (data.entry === void 0 || !func0.call(data, "entry")) && (missing0 = "entry") || (data.runtime === void 0 || !func0.call(data, "runtime")) && (missing0 = "runtime") || (data.sdk === void 0 || !func0.call(data, "sdk")) && (missing0 = "sdk") || (data.boards === void 0 || !func0.call(data, "boards")) && (missing0 = "boards") || (data.modes === void 0 || !func0.call(data, "modes")) && (missing0 = "modes") || (data.permissions === void 0 || !func0.call(data, "permissions")) && (missing0 = "permissions")) {
            validate20.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 of Object.keys(data)) {
              if (!func0.call(schema31.properties, key0)) {
                validate20.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs2 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate20.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.id !== void 0 && func0.call(data, "id")) {
                  let data1 = data.id;
                  const _errs3 = errors;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (typeof data1 === "string") {
                      if (func79(data1) > 64) {
                        validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                        return false;
                      } else {
                        if (func79(data1) < 1) {
                          validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                          return false;
                        } else {
                          if (!pattern4.test(data1)) {
                            validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                  var valid0 = _errs3 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.version !== void 0 && func0.call(data, "version")) {
                    let data2 = data.version;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    if (errors === _errs7) {
                      if (typeof data2 === "string") {
                        if (func79(data2) > 17) {
                          validate20.errors = [{ instancePath: instancePath + "/version", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/maxLength", keyword: "maxLength", params: { limit: 17 }, message: "must NOT have more than 17 characters" }];
                          return false;
                        } else {
                          if (func79(data2) < 1) {
                            validate20.errors = [{ instancePath: instancePath + "/version", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                            return false;
                          } else {
                            if (!pattern5.test(data2)) {
                              validate20.errors = [{ instancePath: instancePath + "/version", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/pattern", keyword: "pattern", params: { pattern: "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$" }, message: 'must match pattern "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate20.errors = [{ instancePath: instancePath + "/version", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.name !== void 0 && func0.call(data, "name")) {
                      let data3 = data.name;
                      const _errs9 = errors;
                      if (errors === _errs9) {
                        if (typeof data3 === "string") {
                          if (func79(data3) > 64) {
                            validate20.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                            return false;
                          } else {
                            if (func79(data3) < 1) {
                              validate20.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                              return false;
                            } else {
                              if (!pattern6.test(data3)) {
                                validate20.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate20.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                      var valid0 = _errs9 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.description !== void 0 && func0.call(data, "description")) {
                        let data4 = data.description;
                        const _errs11 = errors;
                        if (errors === _errs11) {
                          if (typeof data4 === "string") {
                            if (func79(data4) > 280) {
                              validate20.errors = [{ instancePath: instancePath + "/description", schemaPath: "#/properties/description/maxLength", keyword: "maxLength", params: { limit: 280 }, message: "must NOT have more than 280 characters" }];
                              return false;
                            } else {
                              if (func79(data4) < 1) {
                                validate20.errors = [{ instancePath: instancePath + "/description", schemaPath: "#/properties/description/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                return false;
                              } else {
                                if (!pattern6.test(data4)) {
                                  validate20.errors = [{ instancePath: instancePath + "/description", schemaPath: "#/properties/description/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate20.errors = [{ instancePath: instancePath + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                        var valid0 = _errs11 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.author !== void 0 && func0.call(data, "author")) {
                          let data5 = data.author;
                          const _errs13 = errors;
                          if (errors === _errs13) {
                            if (typeof data5 === "string") {
                              if (func79(data5) > 80) {
                                validate20.errors = [{ instancePath: instancePath + "/author", schemaPath: "#/properties/author/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                                return false;
                              } else {
                                if (func79(data5) < 1) {
                                  validate20.errors = [{ instancePath: instancePath + "/author", schemaPath: "#/properties/author/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                  return false;
                                } else {
                                  if (!pattern6.test(data5)) {
                                    validate20.errors = [{ instancePath: instancePath + "/author", schemaPath: "#/properties/author/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                                    return false;
                                  }
                                }
                              }
                            } else {
                              validate20.errors = [{ instancePath: instancePath + "/author", schemaPath: "#/properties/author/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                          var valid0 = _errs13 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.source !== void 0 && func0.call(data, "source")) {
                            let data6 = data.source;
                            const _errs15 = errors;
                            const _errs16 = errors;
                            if (errors === _errs16) {
                              if (typeof data6 === "string") {
                                if (func79(data6) > 200) {
                                  validate20.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" }];
                                  return false;
                                } else {
                                  if (func79(data6) < 1) {
                                    validate20.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                    return false;
                                  } else {
                                    if (!pattern9.test(data6)) {
                                      validate20.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/pattern", keyword: "pattern", params: { pattern: "^https://[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)+/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$" }, message: 'must match pattern "^https://[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)+/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$"' }];
                                      return false;
                                    }
                                  }
                                }
                              } else {
                                validate20.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                return false;
                              }
                            }
                            var valid0 = _errs15 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.license !== void 0 && func0.call(data, "license")) {
                              let data7 = data.license;
                              const _errs18 = errors;
                              if (errors === _errs18) {
                                if (typeof data7 === "string") {
                                  if (func79(data7) > 64) {
                                    validate20.errors = [{ instancePath: instancePath + "/license", schemaPath: "#/properties/license/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                                    return false;
                                  } else {
                                    if (func79(data7) < 1) {
                                      validate20.errors = [{ instancePath: instancePath + "/license", schemaPath: "#/properties/license/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                      return false;
                                    } else {
                                      if (!pattern10.test(data7)) {
                                        validate20.errors = [{ instancePath: instancePath + "/license", schemaPath: "#/properties/license/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9][a-zA-Z0-9.+-]*$" }, message: 'must match pattern "^[a-zA-Z0-9][a-zA-Z0-9.+-]*$"' }];
                                        return false;
                                      }
                                    }
                                  }
                                } else {
                                  validate20.errors = [{ instancePath: instancePath + "/license", schemaPath: "#/properties/license/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                              var valid0 = _errs18 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.category !== void 0 && func0.call(data, "category")) {
                                let data8 = data.category;
                                const _errs20 = errors;
                                if (!(data8 === "games" || data8 === "tools" || data8 === "media" || data8 === "education")) {
                                  validate20.errors = [{ instancePath: instancePath + "/category", schemaPath: "#/properties/category/enum", keyword: "enum", params: { allowedValues: schema31.properties.category.enum }, message: "must be equal to one of the allowed values" }];
                                  return false;
                                }
                                var valid0 = _errs20 === errors;
                              } else {
                                var valid0 = true;
                              }
                              if (valid0) {
                                if (data.artwork !== void 0 && func0.call(data, "artwork")) {
                                  let data9 = data.artwork;
                                  const _errs21 = errors;
                                  if (errors === _errs21) {
                                    if (data9 && typeof data9 == "object" && !Array.isArray(data9)) {
                                      let missing1;
                                      if ((data9.glyph === void 0 || !func0.call(data9, "glyph")) && (missing1 = "glyph") || (data9.color === void 0 || !func0.call(data9, "color")) && (missing1 = "color")) {
                                        validate20.errors = [{ instancePath: instancePath + "/artwork", schemaPath: "#/properties/artwork/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                        return false;
                                      } else {
                                        const _errs23 = errors;
                                        for (const key1 of Object.keys(data9)) {
                                          if (!(key1 === "glyph" || key1 === "color")) {
                                            validate20.errors = [{ instancePath: instancePath + "/artwork", schemaPath: "#/properties/artwork/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                                            return false;
                                            break;
                                          }
                                        }
                                        if (_errs23 === errors) {
                                          if (data9.glyph !== void 0 && func0.call(data9, "glyph")) {
                                            let data10 = data9.glyph;
                                            const _errs24 = errors;
                                            if (errors === _errs24) {
                                              if (typeof data10 === "string") {
                                                if (func79(data10) > 4) {
                                                  validate20.errors = [{ instancePath: instancePath + "/artwork/glyph", schemaPath: "#/properties/artwork/properties/glyph/maxLength", keyword: "maxLength", params: { limit: 4 }, message: "must NOT have more than 4 characters" }];
                                                  return false;
                                                } else {
                                                  if (func79(data10) < 1) {
                                                    validate20.errors = [{ instancePath: instancePath + "/artwork/glyph", schemaPath: "#/properties/artwork/properties/glyph/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                    return false;
                                                  } else {
                                                    if (!pattern11.test(data10)) {
                                                      validate20.errors = [{ instancePath: instancePath + "/artwork/glyph", schemaPath: "#/properties/artwork/properties/glyph/pattern", keyword: "pattern", params: { pattern: "^[A-Z0-9]+$" }, message: 'must match pattern "^[A-Z0-9]+$"' }];
                                                      return false;
                                                    }
                                                  }
                                                }
                                              } else {
                                                validate20.errors = [{ instancePath: instancePath + "/artwork/glyph", schemaPath: "#/properties/artwork/properties/glyph/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                return false;
                                              }
                                            }
                                            var valid4 = _errs24 === errors;
                                          } else {
                                            var valid4 = true;
                                          }
                                          if (valid4) {
                                            if (data9.color !== void 0 && func0.call(data9, "color")) {
                                              let data11 = data9.color;
                                              const _errs26 = errors;
                                              if (errors === _errs26) {
                                                if (typeof data11 === "string") {
                                                  if (func79(data11) > 7) {
                                                    validate20.errors = [{ instancePath: instancePath + "/artwork/color", schemaPath: "#/properties/artwork/properties/color/maxLength", keyword: "maxLength", params: { limit: 7 }, message: "must NOT have more than 7 characters" }];
                                                    return false;
                                                  } else {
                                                    if (func79(data11) < 1) {
                                                      validate20.errors = [{ instancePath: instancePath + "/artwork/color", schemaPath: "#/properties/artwork/properties/color/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                      return false;
                                                    } else {
                                                      if (!pattern12.test(data11)) {
                                                        validate20.errors = [{ instancePath: instancePath + "/artwork/color", schemaPath: "#/properties/artwork/properties/color/pattern", keyword: "pattern", params: { pattern: "^#[a-fA-F0-9]{6}$" }, message: 'must match pattern "^#[a-fA-F0-9]{6}$"' }];
                                                        return false;
                                                      }
                                                    }
                                                  }
                                                } else {
                                                  validate20.errors = [{ instancePath: instancePath + "/artwork/color", schemaPath: "#/properties/artwork/properties/color/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                  return false;
                                                }
                                              }
                                              var valid4 = _errs26 === errors;
                                            } else {
                                              var valid4 = true;
                                            }
                                          }
                                        }
                                      }
                                    } else {
                                      validate20.errors = [{ instancePath: instancePath + "/artwork", schemaPath: "#/properties/artwork/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                      return false;
                                    }
                                  }
                                  var valid0 = _errs21 === errors;
                                } else {
                                  var valid0 = true;
                                }
                                if (valid0) {
                                  if (data.entry !== void 0 && func0.call(data, "entry")) {
                                    const _errs28 = errors;
                                    if ("main" !== data.entry) {
                                      validate20.errors = [{ instancePath: instancePath + "/entry", schemaPath: "#/properties/entry/const", keyword: "const", params: { allowedValue: "main" }, message: "must be equal to constant" }];
                                      return false;
                                    }
                                    var valid0 = _errs28 === errors;
                                  } else {
                                    var valid0 = true;
                                  }
                                  if (valid0) {
                                    if (data.runtime !== void 0 && func0.call(data, "runtime")) {
                                      let data13 = data.runtime;
                                      const _errs29 = errors;
                                      const _errs30 = errors;
                                      if (errors === _errs30) {
                                        if (typeof data13 === "string") {
                                          if (func79(data13) > 18) {
                                            validate20.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/maxLength", keyword: "maxLength", params: { limit: 18 }, message: "must NOT have more than 18 characters" }];
                                            return false;
                                          } else {
                                            if (func79(data13) < 1) {
                                              validate20.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                              return false;
                                            } else {
                                              if (!pattern13.test(data13)) {
                                                validate20.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/pattern", keyword: "pattern", params: { pattern: "^\\^[1-9][0-9]{0,4}\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$" }, message: 'must match pattern "^\\^[1-9][0-9]{0,4}\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$"' }];
                                                return false;
                                              }
                                            }
                                          }
                                        } else {
                                          validate20.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                          return false;
                                        }
                                      }
                                      var valid0 = _errs29 === errors;
                                    } else {
                                      var valid0 = true;
                                    }
                                    if (valid0) {
                                      if (data.sdk !== void 0 && func0.call(data, "sdk")) {
                                        let data14 = data.sdk;
                                        const _errs32 = errors;
                                        const _errs33 = errors;
                                        if (errors === _errs33) {
                                          if (typeof data14 === "string") {
                                            if (func79(data14) > 18) {
                                              validate20.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/maxLength", keyword: "maxLength", params: { limit: 18 }, message: "must NOT have more than 18 characters" }];
                                              return false;
                                            } else {
                                              if (func79(data14) < 1) {
                                                validate20.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                return false;
                                              } else {
                                                if (!pattern13.test(data14)) {
                                                  validate20.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/pattern", keyword: "pattern", params: { pattern: "^\\^[1-9][0-9]{0,4}\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$" }, message: 'must match pattern "^\\^[1-9][0-9]{0,4}\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$"' }];
                                                  return false;
                                                }
                                              }
                                            }
                                          } else {
                                            validate20.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/range/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                            return false;
                                          }
                                        }
                                        var valid0 = _errs32 === errors;
                                      } else {
                                        var valid0 = true;
                                      }
                                      if (valid0) {
                                        if (data.boards !== void 0 && func0.call(data, "boards")) {
                                          let data15 = data.boards;
                                          const _errs35 = errors;
                                          const _errs37 = errors;
                                          let valid7 = true;
                                          const _errs38 = errors;
                                          if (Array.isArray(data15)) {
                                            const _errs39 = errors;
                                            const len0 = data15.length;
                                            for (let i0 = 0; i0 < len0; i0++) {
                                              const _errs40 = errors;
                                              if ("any" !== data15[i0]) {
                                                const err0 = {};
                                                if (vErrors === null) {
                                                  vErrors = [err0];
                                                } else {
                                                  vErrors.push(err0);
                                                }
                                                errors++;
                                              }
                                              var valid8 = _errs40 === errors;
                                              if (valid8) {
                                                break;
                                              }
                                            }
                                            if (!valid8) {
                                              const err1 = {};
                                              if (vErrors === null) {
                                                vErrors = [err1];
                                              } else {
                                                vErrors.push(err1);
                                              }
                                              errors++;
                                            } else {
                                              errors = _errs39;
                                              if (vErrors !== null) {
                                                if (_errs39) {
                                                  vErrors.length = _errs39;
                                                } else {
                                                  vErrors = null;
                                                }
                                              }
                                            }
                                          }
                                          var _valid0 = _errs38 === errors;
                                          errors = _errs37;
                                          if (vErrors !== null) {
                                            if (_errs37) {
                                              vErrors.length = _errs37;
                                            } else {
                                              vErrors = null;
                                            }
                                          }
                                          if (_valid0) {
                                            const _errs41 = errors;
                                            if (Array.isArray(data15)) {
                                              if (data15.length > 1) {
                                                validate20.errors = [{ instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/then/maxItems", keyword: "maxItems", params: { limit: 1 }, message: "must NOT have more than 1 items" }];
                                                return false;
                                              }
                                            }
                                            var _valid0 = _errs41 === errors;
                                            valid7 = _valid0;
                                          }
                                          if (!valid7) {
                                            const err2 = { instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
                                            if (vErrors === null) {
                                              vErrors = [err2];
                                            } else {
                                              vErrors.push(err2);
                                            }
                                            errors++;
                                            validate20.errors = vErrors;
                                            return false;
                                          }
                                          if (errors === _errs35) {
                                            if (Array.isArray(data15)) {
                                              if (data15.length > 16) {
                                                validate20.errors = [{ instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/maxItems", keyword: "maxItems", params: { limit: 16 }, message: "must NOT have more than 16 items" }];
                                                return false;
                                              } else {
                                                if (data15.length < 1) {
                                                  validate20.errors = [{ instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                                  return false;
                                                } else {
                                                  var valid9 = true;
                                                  const len1 = data15.length;
                                                  for (let i1 = 0; i1 < len1; i1++) {
                                                    let data17 = data15[i1];
                                                    const _errs42 = errors;
                                                    const _errs43 = errors;
                                                    if (errors === _errs43) {
                                                      if (typeof data17 === "string") {
                                                        if (func79(data17) > 48) {
                                                          validate20.errors = [{ instancePath: instancePath + "/boards/" + i1, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/maxLength", keyword: "maxLength", params: { limit: 48 }, message: "must NOT have more than 48 characters" }];
                                                          return false;
                                                        } else {
                                                          if (func79(data17) < 1) {
                                                            validate20.errors = [{ instancePath: instancePath + "/boards/" + i1, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                            return false;
                                                          } else {
                                                            if (!pattern15.test(data17)) {
                                                              validate20.errors = [{ instancePath: instancePath + "/boards/" + i1, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*$" }, message: 'must match pattern "^[a-z][a-z0-9-]*$"' }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                      } else {
                                                        validate20.errors = [{ instancePath: instancePath + "/boards/" + i1, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                        return false;
                                                      }
                                                    }
                                                    var valid9 = _errs42 === errors;
                                                    if (!valid9) {
                                                      break;
                                                    }
                                                  }
                                                  if (valid9) {
                                                    let i2 = data15.length;
                                                    let j0;
                                                    if (i2 > 1) {
                                                      outer0: for (; i2--; ) {
                                                        for (j0 = i2; j0--; ) {
                                                          if (func27(data15[i2], data15[j0])) {
                                                            validate20.errors = [{ instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/uniqueItems", keyword: "uniqueItems", params: { i: i2, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i2 + " are identical)" }];
                                                            return false;
                                                            break outer0;
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            } else {
                                              validate20.errors = [{ instancePath: instancePath + "/boards", schemaPath: "#/properties/boards/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                              return false;
                                            }
                                          }
                                          var valid0 = _errs35 === errors;
                                        } else {
                                          var valid0 = true;
                                        }
                                        if (valid0) {
                                          if (data.modes !== void 0 && func0.call(data, "modes")) {
                                            let data18 = data.modes;
                                            const _errs45 = errors;
                                            if (errors === _errs45) {
                                              if (Array.isArray(data18)) {
                                                if (data18.length > 2) {
                                                  validate20.errors = [{ instancePath: instancePath + "/modes", schemaPath: "#/properties/modes/maxItems", keyword: "maxItems", params: { limit: 2 }, message: "must NOT have more than 2 items" }];
                                                  return false;
                                                } else {
                                                  if (data18.length < 1) {
                                                    validate20.errors = [{ instancePath: instancePath + "/modes", schemaPath: "#/properties/modes/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                                    return false;
                                                  } else {
                                                    var valid12 = true;
                                                    const len2 = data18.length;
                                                    for (let i3 = 0; i3 < len2; i3++) {
                                                      let data19 = data18[i3];
                                                      const _errs47 = errors;
                                                      if (!(data19 === "local" || data19 === "hybrid")) {
                                                        validate20.errors = [{ instancePath: instancePath + "/modes/" + i3, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/mode/enum", keyword: "enum", params: { allowedValues: schema39.enum }, message: "must be equal to one of the allowed values" }];
                                                        return false;
                                                      }
                                                      var valid12 = _errs47 === errors;
                                                      if (!valid12) {
                                                        break;
                                                      }
                                                    }
                                                    if (valid12) {
                                                      let i4 = data18.length;
                                                      let j1;
                                                      if (i4 > 1) {
                                                        outer1: for (; i4--; ) {
                                                          for (j1 = i4; j1--; ) {
                                                            if (func27(data18[i4], data18[j1])) {
                                                              validate20.errors = [{ instancePath: instancePath + "/modes", schemaPath: "#/properties/modes/uniqueItems", keyword: "uniqueItems", params: { i: i4, j: j1 }, message: "must NOT have duplicate items (items ## " + j1 + " and " + i4 + " are identical)" }];
                                                              return false;
                                                              break outer1;
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              } else {
                                                validate20.errors = [{ instancePath: instancePath + "/modes", schemaPath: "#/properties/modes/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                return false;
                                              }
                                            }
                                            var valid0 = _errs45 === errors;
                                          } else {
                                            var valid0 = true;
                                          }
                                          if (valid0) {
                                            if (data.permissions !== void 0 && func0.call(data, "permissions")) {
                                              let data20 = data.permissions;
                                              const _errs49 = errors;
                                              const _errs50 = errors;
                                              if (errors === _errs50) {
                                                if (Array.isArray(data20)) {
                                                  if (data20.length > 4) {
                                                    validate20.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/maxItems", keyword: "maxItems", params: { limit: 4 }, message: "must NOT have more than 4 items" }];
                                                    return false;
                                                  } else {
                                                    if (data20.length < 0) {
                                                      validate20.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" }];
                                                      return false;
                                                    } else {
                                                      var valid16 = true;
                                                      const len3 = data20.length;
                                                      for (let i5 = 0; i5 < len3; i5++) {
                                                        let data21 = data20[i5];
                                                        const _errs52 = errors;
                                                        if (!(data21 === "signal.wifi" || data21 === "signal.subghz" || data21 === "player.sd" || data21 === "controller.input")) {
                                                          validate20.errors = [{ instancePath: instancePath + "/permissions/" + i5, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/items/enum", keyword: "enum", params: { allowedValues: schema40.items.enum }, message: "must be equal to one of the allowed values" }];
                                                          return false;
                                                        }
                                                        var valid16 = _errs52 === errors;
                                                        if (!valid16) {
                                                          break;
                                                        }
                                                      }
                                                      if (valid16) {
                                                        let i6 = data20.length;
                                                        let j2;
                                                        if (i6 > 1) {
                                                          outer2: for (; i6--; ) {
                                                            for (j2 = i6; j2--; ) {
                                                              if (func27(data20[i6], data20[j2])) {
                                                                validate20.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/uniqueItems", keyword: "uniqueItems", params: { i: i6, j: j2 }, message: "must NOT have duplicate items (items ## " + j2 + " and " + i6 + " are identical)" }];
                                                                return false;
                                                                break outer2;
                                                              }
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                } else {
                                                  validate20.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                  return false;
                                                }
                                              }
                                              var valid0 = _errs49 === errors;
                                            } else {
                                              var valid0 = true;
                                            }
                                            if (valid0) {
                                              if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                                                const _errs53 = errors;
                                                if (!validate22(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                                                  vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
                                                  errors = vErrors.length;
                                                }
                                                var valid0 = _errs53 === errors;
                                              } else {
                                                var valid0 = true;
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          validate20.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate20.errors = vErrors;
      return errors === 0;
    }
    validate20.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    exports.package = validate24;
    var schema43 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.1.0/package.json", "title": "FlipperCast SDK 1.1.0 package (1.0.0 envelope)", "type": "object", "if": { "required": ["main"], "properties": { "main": { "type": "object", "required": ["type"], "properties": { "type": { "const": "workshop" } } } } }, "then": { "additionalProperties": false, "required": ["schemaVersion", "manifest", "main"], "properties": { "schemaVersion": { "const": "1.0.0" }, "manifest": { "$ref": "../1.0.0/manifest.json", "type": "object", "properties": { "permissions": { "const": [] }, "sdk": { "const": "^1.1.0" }, "runtime": { "const": "^1.1.0" }, "boards": { "const": ["any"] }, "modes": { "const": ["local", "hybrid"] } } }, "main": { "type": "object", "additionalProperties": false, "required": ["type", "activity"], "properties": { "type": { "const": "workshop" }, "activity": { "type": "string", "enum": ["relay", "resistor", "morse", "pixel", "focus", "cargo", "led", "antenna", "display", "duel", "uart", "score", "bits", "orbit", "lapse", "logic"] } } }, "extensions": { "$ref": "../1.0.0/common.json#/$defs/extensions" } } }, "else": { "$ref": "../1.0.0/package.json" } };
    function validate26(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate26.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate26.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate26.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate26.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate26.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate26.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate26.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate26.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate26.errors = vErrors;
      return errors === 0;
    }
    validate26.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    var schema46 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/package.json", "title": "FlipperCast package 1.0.0", "type": "object", "additionalProperties": false, "required": ["schemaVersion", "manifest", "main"], "properties": { "schemaVersion": { "const": "1.0.0" }, "manifest": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/manifest.json" }, "main": { "oneOf": [{ "type": "object", "additionalProperties": false, "required": ["type", "label", "action"], "properties": { "type": { "const": "action" }, "label": { "type": "string", "minLength": 1, "maxLength": 32, "pattern": "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, "action": { "type": "object", "additionalProperties": false, "required": ["type", "sides", "count"], "properties": { "type": { "const": "roll" }, "sides": { "type": "integer", "minimum": 2, "maximum": 100 }, "count": { "type": "integer", "minimum": 1, "maximum": 8 } } } } }, { "type": "object", "additionalProperties": false, "required": ["type", "bands"], "properties": { "type": { "const": "signal" }, "bands": { "type": "array", "minItems": 1, "maxItems": 2, "uniqueItems": true, "items": { "enum": ["wifi", "subghz"] } } } }, { "type": "object", "additionalProperties": false, "required": ["type"], "properties": { "type": { "const": "player" } } }, { "type": "object", "additionalProperties": false, "required": ["type", "players"], "properties": { "type": { "const": "controller" }, "players": { "type": "integer", "minimum": 1, "maximum": 4 } } }] }, "extensions": { "$ref": "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/extensions" } }, "allOf": [{ "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "action" } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [[]] } } } } } }, { "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "player" } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [["player.sd"]] } } } } } }, { "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "controller" } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [["controller.input"]] } } } } } }, { "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "signal" }, "bands": { "const": ["wifi"] } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [["signal.wifi"]] } } } } } }, { "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "signal" }, "bands": { "const": ["subghz"] } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [["signal.subghz"]] } } } } } }, { "if": { "type": "object", "properties": { "main": { "type": "object", "properties": { "type": { "const": "signal" }, "bands": { "type": "array", "minItems": 2 } } } } }, "then": { "type": "object", "properties": { "manifest": { "type": "object", "properties": { "permissions": { "enum": [["signal.wifi", "signal.subghz"], ["signal.subghz", "signal.wifi"]] } } } } } }] };
    var emptyObj0 = /* @__PURE__ */ Object.create(null);
    function validate30(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate30.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate30.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate30.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate30.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate30.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate30.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate30.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate30.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate30.errors = vErrors;
      return errors === 0;
    }
    validate30.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    function validate28(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate28.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      const _errs1 = errors;
      const _errs2 = errors;
      let valid1 = true;
      const _errs3 = errors;
      if (errors === _errs3) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (data.main !== void 0 && func0.call(data, "main")) {
            let data0 = data.main;
            const _errs5 = errors;
            if (errors === _errs5) {
              if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
                if (data0.type !== void 0 && func0.call(data0, "type")) {
                  if ("action" !== data0.type) {
                    const err0 = {};
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  }
                }
              } else {
                const err1 = {};
                if (vErrors === null) {
                  vErrors = [err1];
                } else {
                  vErrors.push(err1);
                }
                errors++;
              }
            }
          }
        } else {
          const err2 = {};
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
      }
      var _valid0 = _errs3 === errors;
      errors = _errs2;
      if (vErrors !== null) {
        if (_errs2) {
          vErrors.length = _errs2;
        } else {
          vErrors = null;
        }
      }
      if (_valid0) {
        const _errs8 = errors;
        if (errors === _errs8) {
          if (data && typeof data == "object" && !Array.isArray(data)) {
            if (data.manifest !== void 0 && func0.call(data, "manifest")) {
              let data2 = data.manifest;
              const _errs10 = errors;
              if (errors === _errs10) {
                if (data2 && typeof data2 == "object" && !Array.isArray(data2)) {
                  if (data2.permissions !== void 0 && func0.call(data2, "permissions")) {
                    const vSchema0 = schema46.allOf[0].then.properties.manifest.properties.permissions.enum;
                    if (!func27(data2.permissions, vSchema0[0])) {
                      validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/0/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[0].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                      return false;
                    }
                  }
                } else {
                  validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/0/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                  return false;
                }
              }
            }
          } else {
            validate28.errors = [{ instancePath, schemaPath: "#/allOf/0/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
            return false;
          }
        }
        var _valid0 = _errs8 === errors;
        valid1 = _valid0;
        if (valid1) {
          var props0 = Object.create(emptyObj0);
          props0.manifest = true;
          props0.main = true;
        }
      }
      if (!valid1) {
        const err3 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
        validate28.errors = vErrors;
        return false;
      }
      var valid0 = _errs1 === errors;
      if (valid0) {
        const _errs13 = errors;
        const _errs14 = errors;
        let valid6 = true;
        const _errs15 = errors;
        if (errors === _errs15) {
          if (data && typeof data == "object" && !Array.isArray(data)) {
            if (data.main !== void 0 && func0.call(data, "main")) {
              let data4 = data.main;
              const _errs17 = errors;
              if (errors === _errs17) {
                if (data4 && typeof data4 == "object" && !Array.isArray(data4)) {
                  if (data4.type !== void 0 && func0.call(data4, "type")) {
                    if ("player" !== data4.type) {
                      const err4 = {};
                      if (vErrors === null) {
                        vErrors = [err4];
                      } else {
                        vErrors.push(err4);
                      }
                      errors++;
                    }
                  }
                } else {
                  const err5 = {};
                  if (vErrors === null) {
                    vErrors = [err5];
                  } else {
                    vErrors.push(err5);
                  }
                  errors++;
                }
              }
            }
          } else {
            const err6 = {};
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
        }
        var _valid1 = _errs15 === errors;
        errors = _errs14;
        if (vErrors !== null) {
          if (_errs14) {
            vErrors.length = _errs14;
          } else {
            vErrors = null;
          }
        }
        if (_valid1) {
          const _errs20 = errors;
          if (errors === _errs20) {
            if (data && typeof data == "object" && !Array.isArray(data)) {
              if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                let data6 = data.manifest;
                const _errs22 = errors;
                if (errors === _errs22) {
                  if (data6 && typeof data6 == "object" && !Array.isArray(data6)) {
                    if (data6.permissions !== void 0 && func0.call(data6, "permissions")) {
                      const vSchema1 = schema46.allOf[1].then.properties.manifest.properties.permissions.enum;
                      if (!func27(data6.permissions, vSchema1[0])) {
                        validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/1/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[1].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                        return false;
                      }
                    }
                  } else {
                    validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/1/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                    return false;
                  }
                }
              }
            } else {
              validate28.errors = [{ instancePath, schemaPath: "#/allOf/1/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
              return false;
            }
          }
          var _valid1 = _errs20 === errors;
          valid6 = _valid1;
          if (valid6) {
            var props1 = Object.create(emptyObj0);
            props1.manifest = true;
            props1.main = true;
          }
        }
        if (!valid6) {
          const err7 = { instancePath, schemaPath: "#/allOf/1/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
          validate28.errors = vErrors;
          return false;
        }
        var valid0 = _errs13 === errors;
        if (valid0) {
          if (props0 !== true && props1 !== void 0) {
            if (props1 === true) {
              props0 = true;
            } else {
              props0 = props0 || Object.create(emptyObj0);
              Object.assign(props0, props1);
            }
          }
          const _errs25 = errors;
          const _errs26 = errors;
          let valid11 = true;
          const _errs27 = errors;
          if (errors === _errs27) {
            if (data && typeof data == "object" && !Array.isArray(data)) {
              if (data.main !== void 0 && func0.call(data, "main")) {
                let data8 = data.main;
                const _errs29 = errors;
                if (errors === _errs29) {
                  if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
                    if (data8.type !== void 0 && func0.call(data8, "type")) {
                      if ("controller" !== data8.type) {
                        const err8 = {};
                        if (vErrors === null) {
                          vErrors = [err8];
                        } else {
                          vErrors.push(err8);
                        }
                        errors++;
                      }
                    }
                  } else {
                    const err9 = {};
                    if (vErrors === null) {
                      vErrors = [err9];
                    } else {
                      vErrors.push(err9);
                    }
                    errors++;
                  }
                }
              }
            } else {
              const err10 = {};
              if (vErrors === null) {
                vErrors = [err10];
              } else {
                vErrors.push(err10);
              }
              errors++;
            }
          }
          var _valid2 = _errs27 === errors;
          errors = _errs26;
          if (vErrors !== null) {
            if (_errs26) {
              vErrors.length = _errs26;
            } else {
              vErrors = null;
            }
          }
          if (_valid2) {
            const _errs32 = errors;
            if (errors === _errs32) {
              if (data && typeof data == "object" && !Array.isArray(data)) {
                if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                  let data10 = data.manifest;
                  const _errs34 = errors;
                  if (errors === _errs34) {
                    if (data10 && typeof data10 == "object" && !Array.isArray(data10)) {
                      if (data10.permissions !== void 0 && func0.call(data10, "permissions")) {
                        const vSchema2 = schema46.allOf[2].then.properties.manifest.properties.permissions.enum;
                        if (!func27(data10.permissions, vSchema2[0])) {
                          validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/2/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[2].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                          return false;
                        }
                      }
                    } else {
                      validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/2/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                      return false;
                    }
                  }
                }
              } else {
                validate28.errors = [{ instancePath, schemaPath: "#/allOf/2/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                return false;
              }
            }
            var _valid2 = _errs32 === errors;
            valid11 = _valid2;
            if (valid11) {
              var props2 = Object.create(emptyObj0);
              props2.manifest = true;
              props2.main = true;
            }
          }
          if (!valid11) {
            const err11 = { instancePath, schemaPath: "#/allOf/2/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
            validate28.errors = vErrors;
            return false;
          }
          var valid0 = _errs25 === errors;
          if (valid0) {
            if (props0 !== true && props2 !== void 0) {
              if (props2 === true) {
                props0 = true;
              } else {
                props0 = props0 || Object.create(emptyObj0);
                Object.assign(props0, props2);
              }
            }
            const _errs37 = errors;
            const _errs38 = errors;
            let valid16 = true;
            const _errs39 = errors;
            if (errors === _errs39) {
              if (data && typeof data == "object" && !Array.isArray(data)) {
                if (data.main !== void 0 && func0.call(data, "main")) {
                  let data12 = data.main;
                  const _errs41 = errors;
                  if (errors === _errs41) {
                    if (data12 && typeof data12 == "object" && !Array.isArray(data12)) {
                      if (data12.type !== void 0 && func0.call(data12, "type")) {
                        const _errs43 = errors;
                        if ("signal" !== data12.type) {
                          const err12 = {};
                          if (vErrors === null) {
                            vErrors = [err12];
                          } else {
                            vErrors.push(err12);
                          }
                          errors++;
                        }
                        var valid18 = _errs43 === errors;
                      } else {
                        var valid18 = true;
                      }
                      if (valid18) {
                        if (data12.bands !== void 0 && func0.call(data12, "bands")) {
                          const _errs44 = errors;
                          if (!func27(data12.bands, schema46.allOf[3].if.properties.main.properties.bands.const)) {
                            const err13 = {};
                            if (vErrors === null) {
                              vErrors = [err13];
                            } else {
                              vErrors.push(err13);
                            }
                            errors++;
                          }
                          var valid18 = _errs44 === errors;
                        } else {
                          var valid18 = true;
                        }
                      }
                    } else {
                      const err14 = {};
                      if (vErrors === null) {
                        vErrors = [err14];
                      } else {
                        vErrors.push(err14);
                      }
                      errors++;
                    }
                  }
                }
              } else {
                const err15 = {};
                if (vErrors === null) {
                  vErrors = [err15];
                } else {
                  vErrors.push(err15);
                }
                errors++;
              }
            }
            var _valid3 = _errs39 === errors;
            errors = _errs38;
            if (vErrors !== null) {
              if (_errs38) {
                vErrors.length = _errs38;
              } else {
                vErrors = null;
              }
            }
            if (_valid3) {
              const _errs45 = errors;
              if (errors === _errs45) {
                if (data && typeof data == "object" && !Array.isArray(data)) {
                  if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                    let data15 = data.manifest;
                    const _errs47 = errors;
                    if (errors === _errs47) {
                      if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
                        if (data15.permissions !== void 0 && func0.call(data15, "permissions")) {
                          const vSchema3 = schema46.allOf[3].then.properties.manifest.properties.permissions.enum;
                          if (!func27(data15.permissions, vSchema3[0])) {
                            validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/3/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[3].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                            return false;
                          }
                        }
                      } else {
                        validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/3/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                        return false;
                      }
                    }
                  }
                } else {
                  validate28.errors = [{ instancePath, schemaPath: "#/allOf/3/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                  return false;
                }
              }
              var _valid3 = _errs45 === errors;
              valid16 = _valid3;
              if (valid16) {
                var props3 = Object.create(emptyObj0);
                props3.manifest = true;
                props3.main = true;
              }
            }
            if (!valid16) {
              const err16 = { instancePath, schemaPath: "#/allOf/3/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
              if (vErrors === null) {
                vErrors = [err16];
              } else {
                vErrors.push(err16);
              }
              errors++;
              validate28.errors = vErrors;
              return false;
            }
            var valid0 = _errs37 === errors;
            if (valid0) {
              if (props0 !== true && props3 !== void 0) {
                if (props3 === true) {
                  props0 = true;
                } else {
                  props0 = props0 || Object.create(emptyObj0);
                  Object.assign(props0, props3);
                }
              }
              const _errs50 = errors;
              const _errs51 = errors;
              let valid21 = true;
              const _errs52 = errors;
              if (errors === _errs52) {
                if (data && typeof data == "object" && !Array.isArray(data)) {
                  if (data.main !== void 0 && func0.call(data, "main")) {
                    let data17 = data.main;
                    const _errs54 = errors;
                    if (errors === _errs54) {
                      if (data17 && typeof data17 == "object" && !Array.isArray(data17)) {
                        if (data17.type !== void 0 && func0.call(data17, "type")) {
                          const _errs56 = errors;
                          if ("signal" !== data17.type) {
                            const err17 = {};
                            if (vErrors === null) {
                              vErrors = [err17];
                            } else {
                              vErrors.push(err17);
                            }
                            errors++;
                          }
                          var valid23 = _errs56 === errors;
                        } else {
                          var valid23 = true;
                        }
                        if (valid23) {
                          if (data17.bands !== void 0 && func0.call(data17, "bands")) {
                            const _errs57 = errors;
                            if (!func27(data17.bands, schema46.allOf[4].if.properties.main.properties.bands.const)) {
                              const err18 = {};
                              if (vErrors === null) {
                                vErrors = [err18];
                              } else {
                                vErrors.push(err18);
                              }
                              errors++;
                            }
                            var valid23 = _errs57 === errors;
                          } else {
                            var valid23 = true;
                          }
                        }
                      } else {
                        const err19 = {};
                        if (vErrors === null) {
                          vErrors = [err19];
                        } else {
                          vErrors.push(err19);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err20 = {};
                  if (vErrors === null) {
                    vErrors = [err20];
                  } else {
                    vErrors.push(err20);
                  }
                  errors++;
                }
              }
              var _valid4 = _errs52 === errors;
              errors = _errs51;
              if (vErrors !== null) {
                if (_errs51) {
                  vErrors.length = _errs51;
                } else {
                  vErrors = null;
                }
              }
              if (_valid4) {
                const _errs58 = errors;
                if (errors === _errs58) {
                  if (data && typeof data == "object" && !Array.isArray(data)) {
                    if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                      let data20 = data.manifest;
                      const _errs60 = errors;
                      if (errors === _errs60) {
                        if (data20 && typeof data20 == "object" && !Array.isArray(data20)) {
                          if (data20.permissions !== void 0 && func0.call(data20, "permissions")) {
                            const vSchema4 = schema46.allOf[4].then.properties.manifest.properties.permissions.enum;
                            if (!func27(data20.permissions, vSchema4[0])) {
                              validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/4/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[4].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                              return false;
                            }
                          }
                        } else {
                          validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/4/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate28.errors = [{ instancePath, schemaPath: "#/allOf/4/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                    return false;
                  }
                }
                var _valid4 = _errs58 === errors;
                valid21 = _valid4;
                if (valid21) {
                  var props4 = Object.create(emptyObj0);
                  props4.manifest = true;
                  props4.main = true;
                }
              }
              if (!valid21) {
                const err21 = { instancePath, schemaPath: "#/allOf/4/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
                if (vErrors === null) {
                  vErrors = [err21];
                } else {
                  vErrors.push(err21);
                }
                errors++;
                validate28.errors = vErrors;
                return false;
              }
              var valid0 = _errs50 === errors;
              if (valid0) {
                if (props0 !== true && props4 !== void 0) {
                  if (props4 === true) {
                    props0 = true;
                  } else {
                    props0 = props0 || Object.create(emptyObj0);
                    Object.assign(props0, props4);
                  }
                }
                const _errs63 = errors;
                const _errs64 = errors;
                let valid26 = true;
                const _errs65 = errors;
                if (errors === _errs65) {
                  if (data && typeof data == "object" && !Array.isArray(data)) {
                    if (data.main !== void 0 && func0.call(data, "main")) {
                      let data22 = data.main;
                      const _errs67 = errors;
                      if (errors === _errs67) {
                        if (data22 && typeof data22 == "object" && !Array.isArray(data22)) {
                          if (data22.type !== void 0 && func0.call(data22, "type")) {
                            const _errs69 = errors;
                            if ("signal" !== data22.type) {
                              const err22 = {};
                              if (vErrors === null) {
                                vErrors = [err22];
                              } else {
                                vErrors.push(err22);
                              }
                              errors++;
                            }
                            var valid28 = _errs69 === errors;
                          } else {
                            var valid28 = true;
                          }
                          if (valid28) {
                            if (data22.bands !== void 0 && func0.call(data22, "bands")) {
                              let data24 = data22.bands;
                              const _errs70 = errors;
                              if (errors === _errs70) {
                                if (Array.isArray(data24)) {
                                  if (data24.length < 2) {
                                    const err23 = {};
                                    if (vErrors === null) {
                                      vErrors = [err23];
                                    } else {
                                      vErrors.push(err23);
                                    }
                                    errors++;
                                  }
                                } else {
                                  const err24 = {};
                                  if (vErrors === null) {
                                    vErrors = [err24];
                                  } else {
                                    vErrors.push(err24);
                                  }
                                  errors++;
                                }
                              }
                              var valid28 = _errs70 === errors;
                            } else {
                              var valid28 = true;
                            }
                          }
                        } else {
                          const err25 = {};
                          if (vErrors === null) {
                            vErrors = [err25];
                          } else {
                            vErrors.push(err25);
                          }
                          errors++;
                        }
                      }
                    }
                  } else {
                    const err26 = {};
                    if (vErrors === null) {
                      vErrors = [err26];
                    } else {
                      vErrors.push(err26);
                    }
                    errors++;
                  }
                }
                var _valid5 = _errs65 === errors;
                errors = _errs64;
                if (vErrors !== null) {
                  if (_errs64) {
                    vErrors.length = _errs64;
                  } else {
                    vErrors = null;
                  }
                }
                if (_valid5) {
                  const _errs72 = errors;
                  if (errors === _errs72) {
                    if (data && typeof data == "object" && !Array.isArray(data)) {
                      if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                        let data25 = data.manifest;
                        const _errs74 = errors;
                        if (errors === _errs74) {
                          if (data25 && typeof data25 == "object" && !Array.isArray(data25)) {
                            if (data25.permissions !== void 0 && func0.call(data25, "permissions")) {
                              let data26 = data25.permissions;
                              const vSchema5 = schema46.allOf[5].then.properties.manifest.properties.permissions.enum;
                              if (!(func27(data26, vSchema5[0]) || func27(data26, vSchema5[1]))) {
                                validate28.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/allOf/5/then/properties/manifest/properties/permissions/enum", keyword: "enum", params: { allowedValues: schema46.allOf[5].then.properties.manifest.properties.permissions.enum }, message: "must be equal to one of the allowed values" }];
                                return false;
                              }
                            }
                          } else {
                            validate28.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/allOf/5/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate28.errors = [{ instancePath, schemaPath: "#/allOf/5/then/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                      return false;
                    }
                  }
                  var _valid5 = _errs72 === errors;
                  valid26 = _valid5;
                  if (valid26) {
                    var props5 = Object.create(emptyObj0);
                    props5.manifest = true;
                    props5.main = true;
                  }
                }
                if (!valid26) {
                  const err27 = { instancePath, schemaPath: "#/allOf/5/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
                  if (vErrors === null) {
                    vErrors = [err27];
                  } else {
                    vErrors.push(err27);
                  }
                  errors++;
                  validate28.errors = vErrors;
                  return false;
                }
                var valid0 = _errs63 === errors;
                if (valid0) {
                  if (props0 !== true && props5 !== void 0) {
                    if (props5 === true) {
                      props0 = true;
                    } else {
                      props0 = props0 || Object.create(emptyObj0);
                      Object.assign(props0, props5);
                    }
                  }
                }
              }
            }
          }
        }
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing0 = "schemaVersion") || (data.manifest === void 0 || !func0.call(data, "manifest")) && (missing0 = "manifest") || (data.main === void 0 || !func0.call(data, "main")) && (missing0 = "main")) {
            validate28.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs77 = errors;
            for (const key0 of Object.keys(data)) {
              if (!(key0 === "schemaVersion" || key0 === "manifest" || key0 === "main" || key0 === "extensions")) {
                validate28.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs77 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs78 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate28.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid31 = _errs78 === errors;
              } else {
                var valid31 = true;
              }
              if (valid31) {
                if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                  const _errs79 = errors;
                  if (!validate20(data.manifest, { instancePath: instancePath + "/manifest", parentData: data, parentDataProperty: "manifest", rootData, dynamicAnchors })) {
                    vErrors = vErrors === null ? validate20.errors : vErrors.concat(validate20.errors);
                    errors = vErrors.length;
                  }
                  var valid31 = _errs79 === errors;
                } else {
                  var valid31 = true;
                }
                if (valid31) {
                  if (data.main !== void 0 && func0.call(data, "main")) {
                    let data29 = data.main;
                    const _errs80 = errors;
                    const _errs81 = errors;
                    let valid32 = false;
                    let passing0 = null;
                    const _errs82 = errors;
                    if (errors === _errs82) {
                      if (data29 && typeof data29 == "object" && !Array.isArray(data29)) {
                        let missing1;
                        if ((data29.type === void 0 || !func0.call(data29, "type")) && (missing1 = "type") || (data29.label === void 0 || !func0.call(data29, "label")) && (missing1 = "label") || (data29.action === void 0 || !func0.call(data29, "action")) && (missing1 = "action")) {
                          const err28 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/0/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" };
                          if (vErrors === null) {
                            vErrors = [err28];
                          } else {
                            vErrors.push(err28);
                          }
                          errors++;
                        } else {
                          const _errs84 = errors;
                          for (const key1 of Object.keys(data29)) {
                            if (!(key1 === "type" || key1 === "label" || key1 === "action")) {
                              const err29 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/0/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                              if (vErrors === null) {
                                vErrors = [err29];
                              } else {
                                vErrors.push(err29);
                              }
                              errors++;
                              break;
                            }
                          }
                          if (_errs84 === errors) {
                            if (data29.type !== void 0 && func0.call(data29, "type")) {
                              const _errs85 = errors;
                              if ("action" !== data29.type) {
                                const err30 = { instancePath: instancePath + "/main/type", schemaPath: "#/properties/main/oneOf/0/properties/type/const", keyword: "const", params: { allowedValue: "action" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err30];
                                } else {
                                  vErrors.push(err30);
                                }
                                errors++;
                              }
                              var valid33 = _errs85 === errors;
                            } else {
                              var valid33 = true;
                            }
                            if (valid33) {
                              if (data29.label !== void 0 && func0.call(data29, "label")) {
                                let data31 = data29.label;
                                const _errs86 = errors;
                                if (errors === _errs86) {
                                  if (typeof data31 === "string") {
                                    if (func79(data31) > 32) {
                                      const err31 = { instancePath: instancePath + "/main/label", schemaPath: "#/properties/main/oneOf/0/properties/label/maxLength", keyword: "maxLength", params: { limit: 32 }, message: "must NOT have more than 32 characters" };
                                      if (vErrors === null) {
                                        vErrors = [err31];
                                      } else {
                                        vErrors.push(err31);
                                      }
                                      errors++;
                                    } else {
                                      if (func79(data31) < 1) {
                                        const err32 = { instancePath: instancePath + "/main/label", schemaPath: "#/properties/main/oneOf/0/properties/label/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                        if (vErrors === null) {
                                          vErrors = [err32];
                                        } else {
                                          vErrors.push(err32);
                                        }
                                        errors++;
                                      } else {
                                        if (!pattern6.test(data31)) {
                                          const err33 = { instancePath: instancePath + "/main/label", schemaPath: "#/properties/main/oneOf/0/properties/label/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' };
                                          if (vErrors === null) {
                                            vErrors = [err33];
                                          } else {
                                            vErrors.push(err33);
                                          }
                                          errors++;
                                        }
                                      }
                                    }
                                  } else {
                                    const err34 = { instancePath: instancePath + "/main/label", schemaPath: "#/properties/main/oneOf/0/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err34];
                                    } else {
                                      vErrors.push(err34);
                                    }
                                    errors++;
                                  }
                                }
                                var valid33 = _errs86 === errors;
                              } else {
                                var valid33 = true;
                              }
                              if (valid33) {
                                if (data29.action !== void 0 && func0.call(data29, "action")) {
                                  let data32 = data29.action;
                                  const _errs88 = errors;
                                  if (errors === _errs88) {
                                    if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
                                      let missing2;
                                      if ((data32.type === void 0 || !func0.call(data32, "type")) && (missing2 = "type") || (data32.sides === void 0 || !func0.call(data32, "sides")) && (missing2 = "sides") || (data32.count === void 0 || !func0.call(data32, "count")) && (missing2 = "count")) {
                                        const err35 = { instancePath: instancePath + "/main/action", schemaPath: "#/properties/main/oneOf/0/properties/action/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" };
                                        if (vErrors === null) {
                                          vErrors = [err35];
                                        } else {
                                          vErrors.push(err35);
                                        }
                                        errors++;
                                      } else {
                                        const _errs90 = errors;
                                        for (const key2 of Object.keys(data32)) {
                                          if (!(key2 === "type" || key2 === "sides" || key2 === "count")) {
                                            const err36 = { instancePath: instancePath + "/main/action", schemaPath: "#/properties/main/oneOf/0/properties/action/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
                                            if (vErrors === null) {
                                              vErrors = [err36];
                                            } else {
                                              vErrors.push(err36);
                                            }
                                            errors++;
                                            break;
                                          }
                                        }
                                        if (_errs90 === errors) {
                                          if (data32.type !== void 0 && func0.call(data32, "type")) {
                                            const _errs91 = errors;
                                            if ("roll" !== data32.type) {
                                              const err37 = { instancePath: instancePath + "/main/action/type", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/type/const", keyword: "const", params: { allowedValue: "roll" }, message: "must be equal to constant" };
                                              if (vErrors === null) {
                                                vErrors = [err37];
                                              } else {
                                                vErrors.push(err37);
                                              }
                                              errors++;
                                            }
                                            var valid34 = _errs91 === errors;
                                          } else {
                                            var valid34 = true;
                                          }
                                          if (valid34) {
                                            if (data32.sides !== void 0 && func0.call(data32, "sides")) {
                                              let data34 = data32.sides;
                                              const _errs92 = errors;
                                              if (!(typeof data34 == "number" && (!(data34 % 1) && !isNaN(data34)) && isFinite(data34))) {
                                                const err38 = { instancePath: instancePath + "/main/action/sides", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/sides/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                                                if (vErrors === null) {
                                                  vErrors = [err38];
                                                } else {
                                                  vErrors.push(err38);
                                                }
                                                errors++;
                                              }
                                              if (errors === _errs92) {
                                                if (typeof data34 == "number" && isFinite(data34)) {
                                                  if (data34 > 100 || isNaN(data34)) {
                                                    const err39 = { instancePath: instancePath + "/main/action/sides", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/sides/maximum", keyword: "maximum", params: { comparison: "<=", limit: 100 }, message: "must be <= 100" };
                                                    if (vErrors === null) {
                                                      vErrors = [err39];
                                                    } else {
                                                      vErrors.push(err39);
                                                    }
                                                    errors++;
                                                  } else {
                                                    if (data34 < 2 || isNaN(data34)) {
                                                      const err40 = { instancePath: instancePath + "/main/action/sides", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/sides/minimum", keyword: "minimum", params: { comparison: ">=", limit: 2 }, message: "must be >= 2" };
                                                      if (vErrors === null) {
                                                        vErrors = [err40];
                                                      } else {
                                                        vErrors.push(err40);
                                                      }
                                                      errors++;
                                                    }
                                                  }
                                                }
                                              }
                                              var valid34 = _errs92 === errors;
                                            } else {
                                              var valid34 = true;
                                            }
                                            if (valid34) {
                                              if (data32.count !== void 0 && func0.call(data32, "count")) {
                                                let data35 = data32.count;
                                                const _errs94 = errors;
                                                if (!(typeof data35 == "number" && (!(data35 % 1) && !isNaN(data35)) && isFinite(data35))) {
                                                  const err41 = { instancePath: instancePath + "/main/action/count", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                                                  if (vErrors === null) {
                                                    vErrors = [err41];
                                                  } else {
                                                    vErrors.push(err41);
                                                  }
                                                  errors++;
                                                }
                                                if (errors === _errs94) {
                                                  if (typeof data35 == "number" && isFinite(data35)) {
                                                    if (data35 > 8 || isNaN(data35)) {
                                                      const err42 = { instancePath: instancePath + "/main/action/count", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/count/maximum", keyword: "maximum", params: { comparison: "<=", limit: 8 }, message: "must be <= 8" };
                                                      if (vErrors === null) {
                                                        vErrors = [err42];
                                                      } else {
                                                        vErrors.push(err42);
                                                      }
                                                      errors++;
                                                    } else {
                                                      if (data35 < 1 || isNaN(data35)) {
                                                        const err43 = { instancePath: instancePath + "/main/action/count", schemaPath: "#/properties/main/oneOf/0/properties/action/properties/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                                                        if (vErrors === null) {
                                                          vErrors = [err43];
                                                        } else {
                                                          vErrors.push(err43);
                                                        }
                                                        errors++;
                                                      }
                                                    }
                                                  }
                                                }
                                                var valid34 = _errs94 === errors;
                                              } else {
                                                var valid34 = true;
                                              }
                                            }
                                          }
                                        }
                                      }
                                    } else {
                                      const err44 = { instancePath: instancePath + "/main/action", schemaPath: "#/properties/main/oneOf/0/properties/action/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                                      if (vErrors === null) {
                                        vErrors = [err44];
                                      } else {
                                        vErrors.push(err44);
                                      }
                                      errors++;
                                    }
                                  }
                                  var valid33 = _errs88 === errors;
                                } else {
                                  var valid33 = true;
                                }
                              }
                            }
                          }
                        }
                      } else {
                        const err45 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/0/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                        if (vErrors === null) {
                          vErrors = [err45];
                        } else {
                          vErrors.push(err45);
                        }
                        errors++;
                      }
                    }
                    var _valid6 = _errs82 === errors;
                    if (_valid6) {
                      valid32 = true;
                      passing0 = 0;
                      var props6 = true;
                    }
                    const _errs96 = errors;
                    if (errors === _errs96) {
                      if (data29 && typeof data29 == "object" && !Array.isArray(data29)) {
                        let missing3;
                        if ((data29.type === void 0 || !func0.call(data29, "type")) && (missing3 = "type") || (data29.bands === void 0 || !func0.call(data29, "bands")) && (missing3 = "bands")) {
                          const err46 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/1/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" };
                          if (vErrors === null) {
                            vErrors = [err46];
                          } else {
                            vErrors.push(err46);
                          }
                          errors++;
                        } else {
                          const _errs98 = errors;
                          for (const key3 of Object.keys(data29)) {
                            if (!(key3 === "type" || key3 === "bands")) {
                              const err47 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
                              if (vErrors === null) {
                                vErrors = [err47];
                              } else {
                                vErrors.push(err47);
                              }
                              errors++;
                              break;
                            }
                          }
                          if (_errs98 === errors) {
                            if (data29.type !== void 0 && func0.call(data29, "type")) {
                              const _errs99 = errors;
                              if ("signal" !== data29.type) {
                                const err48 = { instancePath: instancePath + "/main/type", schemaPath: "#/properties/main/oneOf/1/properties/type/const", keyword: "const", params: { allowedValue: "signal" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err48];
                                } else {
                                  vErrors.push(err48);
                                }
                                errors++;
                              }
                              var valid35 = _errs99 === errors;
                            } else {
                              var valid35 = true;
                            }
                            if (valid35) {
                              if (data29.bands !== void 0 && func0.call(data29, "bands")) {
                                let data37 = data29.bands;
                                const _errs100 = errors;
                                if (errors === _errs100) {
                                  if (Array.isArray(data37)) {
                                    if (data37.length > 2) {
                                      const err49 = { instancePath: instancePath + "/main/bands", schemaPath: "#/properties/main/oneOf/1/properties/bands/maxItems", keyword: "maxItems", params: { limit: 2 }, message: "must NOT have more than 2 items" };
                                      if (vErrors === null) {
                                        vErrors = [err49];
                                      } else {
                                        vErrors.push(err49);
                                      }
                                      errors++;
                                    } else {
                                      if (data37.length < 1) {
                                        const err50 = { instancePath: instancePath + "/main/bands", schemaPath: "#/properties/main/oneOf/1/properties/bands/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
                                        if (vErrors === null) {
                                          vErrors = [err50];
                                        } else {
                                          vErrors.push(err50);
                                        }
                                        errors++;
                                      } else {
                                        var valid36 = true;
                                        const len0 = data37.length;
                                        for (let i0 = 0; i0 < len0; i0++) {
                                          let data38 = data37[i0];
                                          const _errs102 = errors;
                                          if (!(data38 === "wifi" || data38 === "subghz")) {
                                            const err51 = { instancePath: instancePath + "/main/bands/" + i0, schemaPath: "#/properties/main/oneOf/1/properties/bands/items/enum", keyword: "enum", params: { allowedValues: schema46.properties.main.oneOf[1].properties.bands.items.enum }, message: "must be equal to one of the allowed values" };
                                            if (vErrors === null) {
                                              vErrors = [err51];
                                            } else {
                                              vErrors.push(err51);
                                            }
                                            errors++;
                                          }
                                          var valid36 = _errs102 === errors;
                                          if (!valid36) {
                                            break;
                                          }
                                        }
                                        if (valid36) {
                                          let i1 = data37.length;
                                          let j0;
                                          if (i1 > 1) {
                                            outer0: for (; i1--; ) {
                                              for (j0 = i1; j0--; ) {
                                                if (func27(data37[i1], data37[j0])) {
                                                  const err52 = { instancePath: instancePath + "/main/bands", schemaPath: "#/properties/main/oneOf/1/properties/bands/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                                                  if (vErrors === null) {
                                                    vErrors = [err52];
                                                  } else {
                                                    vErrors.push(err52);
                                                  }
                                                  errors++;
                                                  break outer0;
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  } else {
                                    const err53 = { instancePath: instancePath + "/main/bands", schemaPath: "#/properties/main/oneOf/1/properties/bands/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                                    if (vErrors === null) {
                                      vErrors = [err53];
                                    } else {
                                      vErrors.push(err53);
                                    }
                                    errors++;
                                  }
                                }
                                var valid35 = _errs100 === errors;
                              } else {
                                var valid35 = true;
                              }
                            }
                          }
                        }
                      } else {
                        const err54 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                        if (vErrors === null) {
                          vErrors = [err54];
                        } else {
                          vErrors.push(err54);
                        }
                        errors++;
                      }
                    }
                    var _valid6 = _errs96 === errors;
                    if (_valid6 && valid32) {
                      valid32 = false;
                      passing0 = [passing0, 1];
                    } else {
                      if (_valid6) {
                        valid32 = true;
                        passing0 = 1;
                        if (props6 !== true) {
                          props6 = true;
                        }
                      }
                      const _errs103 = errors;
                      if (errors === _errs103) {
                        if (data29 && typeof data29 == "object" && !Array.isArray(data29)) {
                          let missing4;
                          if ((data29.type === void 0 || !func0.call(data29, "type")) && (missing4 = "type")) {
                            const err55 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/2/required", keyword: "required", params: { missingProperty: missing4 }, message: "must have required property '" + missing4 + "'" };
                            if (vErrors === null) {
                              vErrors = [err55];
                            } else {
                              vErrors.push(err55);
                            }
                            errors++;
                          } else {
                            const _errs105 = errors;
                            for (const key4 of Object.keys(data29)) {
                              if (!(key4 === "type")) {
                                const err56 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/2/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties" };
                                if (vErrors === null) {
                                  vErrors = [err56];
                                } else {
                                  vErrors.push(err56);
                                }
                                errors++;
                                break;
                              }
                            }
                            if (_errs105 === errors) {
                              if (data29.type !== void 0 && func0.call(data29, "type")) {
                                if ("player" !== data29.type) {
                                  const err57 = { instancePath: instancePath + "/main/type", schemaPath: "#/properties/main/oneOf/2/properties/type/const", keyword: "const", params: { allowedValue: "player" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err57];
                                  } else {
                                    vErrors.push(err57);
                                  }
                                  errors++;
                                }
                              }
                            }
                          }
                        } else {
                          const err58 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/2/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                          if (vErrors === null) {
                            vErrors = [err58];
                          } else {
                            vErrors.push(err58);
                          }
                          errors++;
                        }
                      }
                      var _valid6 = _errs103 === errors;
                      if (_valid6 && valid32) {
                        valid32 = false;
                        passing0 = [passing0, 2];
                      } else {
                        if (_valid6) {
                          valid32 = true;
                          passing0 = 2;
                          if (props6 !== true) {
                            props6 = true;
                          }
                        }
                        const _errs107 = errors;
                        if (errors === _errs107) {
                          if (data29 && typeof data29 == "object" && !Array.isArray(data29)) {
                            let missing5;
                            if ((data29.type === void 0 || !func0.call(data29, "type")) && (missing5 = "type") || (data29.players === void 0 || !func0.call(data29, "players")) && (missing5 = "players")) {
                              const err59 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/3/required", keyword: "required", params: { missingProperty: missing5 }, message: "must have required property '" + missing5 + "'" };
                              if (vErrors === null) {
                                vErrors = [err59];
                              } else {
                                vErrors.push(err59);
                              }
                              errors++;
                            } else {
                              const _errs109 = errors;
                              for (const key5 of Object.keys(data29)) {
                                if (!(key5 === "type" || key5 === "players")) {
                                  const err60 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/3/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties" };
                                  if (vErrors === null) {
                                    vErrors = [err60];
                                  } else {
                                    vErrors.push(err60);
                                  }
                                  errors++;
                                  break;
                                }
                              }
                              if (_errs109 === errors) {
                                if (data29.type !== void 0 && func0.call(data29, "type")) {
                                  const _errs110 = errors;
                                  if ("controller" !== data29.type) {
                                    const err61 = { instancePath: instancePath + "/main/type", schemaPath: "#/properties/main/oneOf/3/properties/type/const", keyword: "const", params: { allowedValue: "controller" }, message: "must be equal to constant" };
                                    if (vErrors === null) {
                                      vErrors = [err61];
                                    } else {
                                      vErrors.push(err61);
                                    }
                                    errors++;
                                  }
                                  var valid39 = _errs110 === errors;
                                } else {
                                  var valid39 = true;
                                }
                                if (valid39) {
                                  if (data29.players !== void 0 && func0.call(data29, "players")) {
                                    let data41 = data29.players;
                                    const _errs111 = errors;
                                    if (!(typeof data41 == "number" && (!(data41 % 1) && !isNaN(data41)) && isFinite(data41))) {
                                      const err62 = { instancePath: instancePath + "/main/players", schemaPath: "#/properties/main/oneOf/3/properties/players/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                                      if (vErrors === null) {
                                        vErrors = [err62];
                                      } else {
                                        vErrors.push(err62);
                                      }
                                      errors++;
                                    }
                                    if (errors === _errs111) {
                                      if (typeof data41 == "number" && isFinite(data41)) {
                                        if (data41 > 4 || isNaN(data41)) {
                                          const err63 = { instancePath: instancePath + "/main/players", schemaPath: "#/properties/main/oneOf/3/properties/players/maximum", keyword: "maximum", params: { comparison: "<=", limit: 4 }, message: "must be <= 4" };
                                          if (vErrors === null) {
                                            vErrors = [err63];
                                          } else {
                                            vErrors.push(err63);
                                          }
                                          errors++;
                                        } else {
                                          if (data41 < 1 || isNaN(data41)) {
                                            const err64 = { instancePath: instancePath + "/main/players", schemaPath: "#/properties/main/oneOf/3/properties/players/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                                            if (vErrors === null) {
                                              vErrors = [err64];
                                            } else {
                                              vErrors.push(err64);
                                            }
                                            errors++;
                                          }
                                        }
                                      }
                                    }
                                    var valid39 = _errs111 === errors;
                                  } else {
                                    var valid39 = true;
                                  }
                                }
                              }
                            }
                          } else {
                            const err65 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf/3/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                            if (vErrors === null) {
                              vErrors = [err65];
                            } else {
                              vErrors.push(err65);
                            }
                            errors++;
                          }
                        }
                        var _valid6 = _errs107 === errors;
                        if (_valid6 && valid32) {
                          valid32 = false;
                          passing0 = [passing0, 3];
                        } else {
                          if (_valid6) {
                            valid32 = true;
                            passing0 = 3;
                            if (props6 !== true) {
                              props6 = true;
                            }
                          }
                        }
                      }
                    }
                    if (!valid32) {
                      const err66 = { instancePath: instancePath + "/main", schemaPath: "#/properties/main/oneOf", keyword: "oneOf", params: { passingSchemas: passing0 }, message: "must match exactly one schema in oneOf" };
                      if (vErrors === null) {
                        vErrors = [err66];
                      } else {
                        vErrors.push(err66);
                      }
                      errors++;
                      validate28.errors = vErrors;
                      return false;
                    } else {
                      errors = _errs81;
                      if (vErrors !== null) {
                        if (_errs81) {
                          vErrors.length = _errs81;
                        } else {
                          vErrors = null;
                        }
                      }
                    }
                    var valid31 = _errs80 === errors;
                  } else {
                    var valid31 = true;
                  }
                  if (valid31) {
                    if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                      const _errs113 = errors;
                      if (!validate30(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                        vErrors = vErrors === null ? validate30.errors : vErrors.concat(validate30.errors);
                        errors = vErrors.length;
                      }
                      var valid31 = _errs113 === errors;
                    } else {
                      var valid31 = true;
                    }
                  }
                }
              }
            }
          }
        } else {
          validate28.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate28.errors = vErrors;
      return errors === 0;
    }
    validate28.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    function validate24(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate24.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (!(data && typeof data == "object" && !Array.isArray(data))) {
        validate24.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
        return false;
      }
      const _errs1 = errors;
      let valid0 = true;
      const _errs2 = errors;
      if (data && typeof data == "object" && !Array.isArray(data)) {
        let missing0;
        if ((data.main === void 0 || !func0.call(data, "main")) && (missing0 = "main")) {
          const err0 = {};
          if (vErrors === null) {
            vErrors = [err0];
          } else {
            vErrors.push(err0);
          }
          errors++;
        } else {
          if (data.main !== void 0 && func0.call(data, "main")) {
            let data0 = data.main;
            const _errs3 = errors;
            if (errors === _errs3) {
              if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
                let missing1;
                if ((data0.type === void 0 || !func0.call(data0, "type")) && (missing1 = "type")) {
                  const err1 = {};
                  if (vErrors === null) {
                    vErrors = [err1];
                  } else {
                    vErrors.push(err1);
                  }
                  errors++;
                } else {
                  if (data0.type !== void 0 && func0.call(data0, "type")) {
                    if ("workshop" !== data0.type) {
                      const err2 = {};
                      if (vErrors === null) {
                        vErrors = [err2];
                      } else {
                        vErrors.push(err2);
                      }
                      errors++;
                    }
                  }
                }
              } else {
                const err3 = {};
                if (vErrors === null) {
                  vErrors = [err3];
                } else {
                  vErrors.push(err3);
                }
                errors++;
              }
            }
          }
        }
      }
      var _valid0 = _errs2 === errors;
      errors = _errs1;
      if (vErrors !== null) {
        if (_errs1) {
          vErrors.length = _errs1;
        } else {
          vErrors = null;
        }
      }
      let ifClause0;
      if (_valid0) {
        const _errs6 = errors;
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing2;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing2 = "schemaVersion") || (data.manifest === void 0 || !func0.call(data, "manifest")) && (missing2 = "manifest") || (data.main === void 0 || !func0.call(data, "main")) && (missing2 = "main")) {
            validate24.errors = [{ instancePath, schemaPath: "#/then/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" }];
            return false;
          } else {
            const _errs7 = errors;
            for (const key0 of Object.keys(data)) {
              if (!(key0 === "schemaVersion" || key0 === "manifest" || key0 === "main" || key0 === "extensions")) {
                validate24.errors = [{ instancePath, schemaPath: "#/then/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs7 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs8 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate24.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/then/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid3 = _errs8 === errors;
              } else {
                var valid3 = true;
              }
              if (valid3) {
                if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                  let data3 = data.manifest;
                  const _errs9 = errors;
                  if (!validate20(data3, { instancePath: instancePath + "/manifest", parentData: data, parentDataProperty: "manifest", rootData, dynamicAnchors })) {
                    vErrors = vErrors === null ? validate20.errors : vErrors.concat(validate20.errors);
                    errors = vErrors.length;
                  }
                  if (errors === _errs9) {
                    if (data3 && typeof data3 == "object" && !Array.isArray(data3)) {
                      if (data3.permissions !== void 0 && func0.call(data3, "permissions")) {
                        const _errs11 = errors;
                        if (!func27(data3.permissions, schema43.then.properties.manifest.properties.permissions.const)) {
                          validate24.errors = [{ instancePath: instancePath + "/manifest/permissions", schemaPath: "#/then/properties/manifest/properties/permissions/const", keyword: "const", params: { allowedValue: schema43.then.properties.manifest.properties.permissions.const }, message: "must be equal to constant" }];
                          return false;
                        }
                        var valid4 = _errs11 === errors;
                      } else {
                        var valid4 = true;
                      }
                      if (valid4) {
                        if (data3.sdk !== void 0 && func0.call(data3, "sdk")) {
                          const _errs12 = errors;
                          if ("^1.1.0" !== data3.sdk) {
                            validate24.errors = [{ instancePath: instancePath + "/manifest/sdk", schemaPath: "#/then/properties/manifest/properties/sdk/const", keyword: "const", params: { allowedValue: "^1.1.0" }, message: "must be equal to constant" }];
                            return false;
                          }
                          var valid4 = _errs12 === errors;
                        } else {
                          var valid4 = true;
                        }
                        if (valid4) {
                          if (data3.runtime !== void 0 && func0.call(data3, "runtime")) {
                            const _errs13 = errors;
                            if ("^1.1.0" !== data3.runtime) {
                              validate24.errors = [{ instancePath: instancePath + "/manifest/runtime", schemaPath: "#/then/properties/manifest/properties/runtime/const", keyword: "const", params: { allowedValue: "^1.1.0" }, message: "must be equal to constant" }];
                              return false;
                            }
                            var valid4 = _errs13 === errors;
                          } else {
                            var valid4 = true;
                          }
                          if (valid4) {
                            if (data3.boards !== void 0 && func0.call(data3, "boards")) {
                              const _errs14 = errors;
                              if (!func27(data3.boards, schema43.then.properties.manifest.properties.boards.const)) {
                                validate24.errors = [{ instancePath: instancePath + "/manifest/boards", schemaPath: "#/then/properties/manifest/properties/boards/const", keyword: "const", params: { allowedValue: schema43.then.properties.manifest.properties.boards.const }, message: "must be equal to constant" }];
                                return false;
                              }
                              var valid4 = _errs14 === errors;
                            } else {
                              var valid4 = true;
                            }
                            if (valid4) {
                              if (data3.modes !== void 0 && func0.call(data3, "modes")) {
                                const _errs15 = errors;
                                if (!func27(data3.modes, schema43.then.properties.manifest.properties.modes.const)) {
                                  validate24.errors = [{ instancePath: instancePath + "/manifest/modes", schemaPath: "#/then/properties/manifest/properties/modes/const", keyword: "const", params: { allowedValue: schema43.then.properties.manifest.properties.modes.const }, message: "must be equal to constant" }];
                                  return false;
                                }
                                var valid4 = _errs15 === errors;
                              } else {
                                var valid4 = true;
                              }
                            }
                          }
                        }
                      }
                    } else {
                      validate24.errors = [{ instancePath: instancePath + "/manifest", schemaPath: "#/then/properties/manifest/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                      return false;
                    }
                  }
                  var valid3 = _errs9 === errors;
                } else {
                  var valid3 = true;
                }
                if (valid3) {
                  if (data.main !== void 0 && func0.call(data, "main")) {
                    let data9 = data.main;
                    const _errs16 = errors;
                    if (errors === _errs16) {
                      if (data9 && typeof data9 == "object" && !Array.isArray(data9)) {
                        let missing3;
                        if ((data9.type === void 0 || !func0.call(data9, "type")) && (missing3 = "type") || (data9.activity === void 0 || !func0.call(data9, "activity")) && (missing3 = "activity")) {
                          validate24.errors = [{ instancePath: instancePath + "/main", schemaPath: "#/then/properties/main/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" }];
                          return false;
                        } else {
                          const _errs18 = errors;
                          for (const key1 of Object.keys(data9)) {
                            if (!(key1 === "type" || key1 === "activity")) {
                              validate24.errors = [{ instancePath: instancePath + "/main", schemaPath: "#/then/properties/main/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                              return false;
                              break;
                            }
                          }
                          if (_errs18 === errors) {
                            if (data9.type !== void 0 && func0.call(data9, "type")) {
                              const _errs19 = errors;
                              if ("workshop" !== data9.type) {
                                validate24.errors = [{ instancePath: instancePath + "/main/type", schemaPath: "#/then/properties/main/properties/type/const", keyword: "const", params: { allowedValue: "workshop" }, message: "must be equal to constant" }];
                                return false;
                              }
                              var valid5 = _errs19 === errors;
                            } else {
                              var valid5 = true;
                            }
                            if (valid5) {
                              if (data9.activity !== void 0 && func0.call(data9, "activity")) {
                                let data11 = data9.activity;
                                const _errs20 = errors;
                                if (typeof data11 !== "string") {
                                  validate24.errors = [{ instancePath: instancePath + "/main/activity", schemaPath: "#/then/properties/main/properties/activity/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                                if (!(data11 === "relay" || data11 === "resistor" || data11 === "morse" || data11 === "pixel" || data11 === "focus" || data11 === "cargo" || data11 === "led" || data11 === "antenna" || data11 === "display" || data11 === "duel" || data11 === "uart" || data11 === "score" || data11 === "bits" || data11 === "orbit" || data11 === "lapse" || data11 === "logic")) {
                                  validate24.errors = [{ instancePath: instancePath + "/main/activity", schemaPath: "#/then/properties/main/properties/activity/enum", keyword: "enum", params: { allowedValues: schema43.then.properties.main.properties.activity.enum }, message: "must be equal to one of the allowed values" }];
                                  return false;
                                }
                                var valid5 = _errs20 === errors;
                              } else {
                                var valid5 = true;
                              }
                            }
                          }
                        }
                      } else {
                        validate24.errors = [{ instancePath: instancePath + "/main", schemaPath: "#/then/properties/main/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                        return false;
                      }
                    }
                    var valid3 = _errs16 === errors;
                  } else {
                    var valid3 = true;
                  }
                  if (valid3) {
                    if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                      const _errs22 = errors;
                      if (!validate26(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                        vErrors = vErrors === null ? validate26.errors : vErrors.concat(validate26.errors);
                        errors = vErrors.length;
                      }
                      var valid3 = _errs22 === errors;
                    } else {
                      var valid3 = true;
                    }
                  }
                }
              }
            }
          }
        }
        var _valid0 = _errs6 === errors;
        valid0 = _valid0;
        if (valid0) {
          var props0 = true;
        }
        ifClause0 = "then";
      } else {
        const _errs23 = errors;
        if (!validate28(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate28.errors : vErrors.concat(validate28.errors);
          errors = vErrors.length;
        }
        var _valid0 = _errs23 === errors;
        valid0 = _valid0;
        if (valid0) {
          if (props0 !== true) {
            props0 = true;
          }
        }
        ifClause0 = "else";
      }
      if (!valid0) {
        const err4 = { instancePath, schemaPath: "#/if", keyword: "if", params: { failingKeyword: ifClause0 }, message: 'must match "' + ifClause0 + '" schema' };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
        validate24.errors = vErrors;
        return false;
      }
      validate24.errors = vErrors;
      evaluated0.props = props0;
      return errors === 0;
    }
    validate24.evaluated = { "dynamicProps": true, "dynamicItems": false };
    exports.release = validate33;
    function validate35(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate35.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate35.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate35.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate35.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate35.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate35.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate35.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate35.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate35.errors = vErrors;
      return errors === 0;
    }
    validate35.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    var pattern23 = new RegExp("^[a-z0-9][a-z0-9_-]*(?:\\.[a-z0-9_-]+)*\\.fcp\\.json$", "u");
    var pattern24 = new RegExp("^[0-9a-f]{64}$", "u");
    function validate33(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate33.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing0 = "schemaVersion") || (data.manifest === void 0 || !func0.call(data, "manifest")) && (missing0 = "manifest") || (data.path === void 0 || !func0.call(data, "path")) && (missing0 = "path") || (data.size === void 0 || !func0.call(data, "size")) && (missing0 = "size") || (data.sha256 === void 0 || !func0.call(data, "sha256")) && (missing0 = "sha256")) {
            validate33.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 of Object.keys(data)) {
              if (!(key0 === "schemaVersion" || key0 === "manifest" || key0 === "path" || key0 === "size" || key0 === "sha256" || key0 === "extensions")) {
                validate33.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs2 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate33.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.manifest !== void 0 && func0.call(data, "manifest")) {
                  const _errs3 = errors;
                  if (!validate20(data.manifest, { instancePath: instancePath + "/manifest", parentData: data, parentDataProperty: "manifest", rootData, dynamicAnchors })) {
                    vErrors = vErrors === null ? validate20.errors : vErrors.concat(validate20.errors);
                    errors = vErrors.length;
                  }
                  var valid0 = _errs3 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.path !== void 0 && func0.call(data, "path")) {
                    let data2 = data.path;
                    const _errs4 = errors;
                    if (errors === _errs4) {
                      if (typeof data2 === "string") {
                        if (func79(data2) > 96) {
                          validate33.errors = [{ instancePath: instancePath + "/path", schemaPath: "#/properties/path/maxLength", keyword: "maxLength", params: { limit: 96 }, message: "must NOT have more than 96 characters" }];
                          return false;
                        } else {
                          if (func79(data2) < 1) {
                            validate33.errors = [{ instancePath: instancePath + "/path", schemaPath: "#/properties/path/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                            return false;
                          } else {
                            if (!pattern23.test(data2)) {
                              validate33.errors = [{ instancePath: instancePath + "/path", schemaPath: "#/properties/path/pattern", keyword: "pattern", params: { pattern: "^[a-z0-9][a-z0-9_-]*(?:\\.[a-z0-9_-]+)*\\.fcp\\.json$" }, message: 'must match pattern "^[a-z0-9][a-z0-9_-]*(?:\\.[a-z0-9_-]+)*\\.fcp\\.json$"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate33.errors = [{ instancePath: instancePath + "/path", schemaPath: "#/properties/path/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs4 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.size !== void 0 && func0.call(data, "size")) {
                      let data3 = data.size;
                      const _errs6 = errors;
                      if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3)) && isFinite(data3))) {
                        validate33.errors = [{ instancePath: instancePath + "/size", schemaPath: "#/properties/size/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                        return false;
                      }
                      if (errors === _errs6) {
                        if (typeof data3 == "number" && isFinite(data3)) {
                          if (data3 > 16384 || isNaN(data3)) {
                            validate33.errors = [{ instancePath: instancePath + "/size", schemaPath: "#/properties/size/maximum", keyword: "maximum", params: { comparison: "<=", limit: 16384 }, message: "must be <= 16384" }];
                            return false;
                          } else {
                            if (data3 < 1 || isNaN(data3)) {
                              validate33.errors = [{ instancePath: instancePath + "/size", schemaPath: "#/properties/size/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" }];
                              return false;
                            }
                          }
                        }
                      }
                      var valid0 = _errs6 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.sha256 !== void 0 && func0.call(data, "sha256")) {
                        let data4 = data.sha256;
                        const _errs8 = errors;
                        if (errors === _errs8) {
                          if (typeof data4 === "string") {
                            if (func79(data4) > 64) {
                              validate33.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                              return false;
                            } else {
                              if (func79(data4) < 1) {
                                validate33.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                return false;
                              } else {
                                if (!pattern24.test(data4)) {
                                  validate33.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/pattern", keyword: "pattern", params: { pattern: "^[0-9a-f]{64}$" }, message: 'must match pattern "^[0-9a-f]{64}$"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate33.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                        var valid0 = _errs8 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                          const _errs10 = errors;
                          if (!validate35(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                            vErrors = vErrors === null ? validate35.errors : vErrors.concat(validate35.errors);
                            errors = vErrors.length;
                          }
                          var valid0 = _errs10 === errors;
                        } else {
                          var valid0 = true;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          validate33.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate33.errors = vErrors;
      return errors === 0;
    }
    validate33.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    exports.catalog = validate37;
    function validate39(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate39.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate39.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate39.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate39.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate39.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate39.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate39.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate39.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate39.errors = vErrors;
      return errors === 0;
    }
    validate39.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    function validate37(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate37.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing0 = "schemaVersion") || (data.id === void 0 || !func0.call(data, "id")) && (missing0 = "id") || (data.name === void 0 || !func0.call(data, "name")) && (missing0 = "name") || (data.publisher === void 0 || !func0.call(data, "publisher")) && (missing0 = "publisher") || (data.source === void 0 || !func0.call(data, "source")) && (missing0 = "source") || (data.releases === void 0 || !func0.call(data, "releases")) && (missing0 = "releases")) {
            validate37.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 of Object.keys(data)) {
              if (!(key0 === "schemaVersion" || key0 === "id" || key0 === "name" || key0 === "publisher" || key0 === "source" || key0 === "releases" || key0 === "extensions")) {
                validate37.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs2 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate37.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.id !== void 0 && func0.call(data, "id")) {
                  let data1 = data.id;
                  const _errs3 = errors;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (typeof data1 === "string") {
                      if (func79(data1) > 64) {
                        validate37.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                        return false;
                      } else {
                        if (func79(data1) < 1) {
                          validate37.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                          return false;
                        } else {
                          if (!pattern4.test(data1)) {
                            validate37.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate37.errors = [{ instancePath: instancePath + "/id", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                  var valid0 = _errs3 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.name !== void 0 && func0.call(data, "name")) {
                    let data2 = data.name;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (typeof data2 === "string") {
                        if (func79(data2) > 64) {
                          validate37.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                          return false;
                        } else {
                          if (func79(data2) < 1) {
                            validate37.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                            return false;
                          } else {
                            if (!pattern6.test(data2)) {
                              validate37.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate37.errors = [{ instancePath: instancePath + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.publisher !== void 0 && func0.call(data, "publisher")) {
                      let data3 = data.publisher;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (typeof data3 === "string") {
                          if (func79(data3) > 80) {
                            validate37.errors = [{ instancePath: instancePath + "/publisher", schemaPath: "#/properties/publisher/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                            return false;
                          } else {
                            if (func79(data3) < 1) {
                              validate37.errors = [{ instancePath: instancePath + "/publisher", schemaPath: "#/properties/publisher/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                              return false;
                            } else {
                              if (!pattern6.test(data3)) {
                                validate37.errors = [{ instancePath: instancePath + "/publisher", schemaPath: "#/properties/publisher/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate37.errors = [{ instancePath: instancePath + "/publisher", schemaPath: "#/properties/publisher/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.source !== void 0 && func0.call(data, "source")) {
                        let data4 = data.source;
                        const _errs10 = errors;
                        const _errs11 = errors;
                        if (errors === _errs11) {
                          if (typeof data4 === "string") {
                            if (func79(data4) > 200) {
                              validate37.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/maxLength", keyword: "maxLength", params: { limit: 200 }, message: "must NOT have more than 200 characters" }];
                              return false;
                            } else {
                              if (func79(data4) < 1) {
                                validate37.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                return false;
                              } else {
                                if (!pattern9.test(data4)) {
                                  validate37.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/pattern", keyword: "pattern", params: { pattern: "^https://[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)+/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$" }, message: 'must match pattern "^https://[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)+/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate37.errors = [{ instancePath: instancePath + "/source", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/source/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.releases !== void 0 && func0.call(data, "releases")) {
                          let data5 = data.releases;
                          const _errs13 = errors;
                          if (errors === _errs13) {
                            if (Array.isArray(data5)) {
                              if (data5.length > 64) {
                                validate37.errors = [{ instancePath: instancePath + "/releases", schemaPath: "#/properties/releases/maxItems", keyword: "maxItems", params: { limit: 64 }, message: "must NOT have more than 64 items" }];
                                return false;
                              } else {
                                if (data5.length < 0) {
                                  validate37.errors = [{ instancePath: instancePath + "/releases", schemaPath: "#/properties/releases/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" }];
                                  return false;
                                } else {
                                  var valid3 = true;
                                  const len0 = data5.length;
                                  for (let i0 = 0; i0 < len0; i0++) {
                                    const _errs15 = errors;
                                    if (!validate33(data5[i0], { instancePath: instancePath + "/releases/" + i0, parentData: data5, parentDataProperty: i0, rootData, dynamicAnchors })) {
                                      vErrors = vErrors === null ? validate33.errors : vErrors.concat(validate33.errors);
                                      errors = vErrors.length;
                                    }
                                    var valid3 = _errs15 === errors;
                                    if (!valid3) {
                                      break;
                                    }
                                  }
                                }
                              }
                            } else {
                              validate37.errors = [{ instancePath: instancePath + "/releases", schemaPath: "#/properties/releases/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                              return false;
                            }
                          }
                          var valid0 = _errs13 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                            const _errs16 = errors;
                            if (!validate39(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                              vErrors = vErrors === null ? validate39.errors : vErrors.concat(validate39.errors);
                              errors = vErrors.length;
                            }
                            var valid0 = _errs16 === errors;
                          } else {
                            var valid0 = true;
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          validate37.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate37.errors = vErrors;
      return errors === 0;
    }
    validate37.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    exports.capabilities = validate41;
    function validate42(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate42.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (Object.keys(data).length > 8) {
            validate42.errors = [{ instancePath, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 8 }, message: "must NOT have more than 8 properties" }];
            return false;
          } else {
            for (const key0 of Object.keys(data)) {
              const _errs1 = errors;
              const _errs2 = errors;
              if (errors === _errs2) {
                if (typeof key0 === "string") {
                  if (func79(key0) > 64) {
                    const err0 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters", propertyName: key0 };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  } else {
                    if (func79(key0) < 1) {
                      const err1 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", propertyName: key0 };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    } else {
                      if (!pattern4.test(key0)) {
                        const err2 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9-]*)+$"', propertyName: key0 };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err3 = { instancePath, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
              }
              var valid0 = _errs1 === errors;
              if (!valid0) {
                const err4 = { instancePath, schemaPath: "#/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                validate42.errors = vErrors;
                return false;
                break;
              }
            }
            if (valid0) {
              for (const key1 of Object.keys(data)) {
                let data0 = data[key1];
                const _errs5 = errors;
                if (errors === _errs5) {
                  if (typeof data0 === "string") {
                    if (func79(data0) > 128) {
                      validate42.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" }];
                      return false;
                    } else {
                      if (func79(data0) < 1) {
                        validate42.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern6.test(data0)) {
                          validate42.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$" }, message: 'must match pattern "^[^\\s\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069][^\\x00-\\x1f\\x7f-\\x9f\\u2028-\\u202e\\u2066-\\u2069]*$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate42.errors = [{ instancePath: instancePath + "/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/additionalProperties/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid2 = _errs5 === errors;
                if (!valid2) {
                  break;
                }
              }
            }
          }
        } else {
          validate42.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate42.errors = vErrors;
      return errors === 0;
    }
    validate42.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    function validate41(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      ;
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate41.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if ((data.schemaVersion === void 0 || !func0.call(data, "schemaVersion")) && (missing0 = "schemaVersion") || (data.runtime === void 0 || !func0.call(data, "runtime")) && (missing0 = "runtime") || (data.sdk === void 0 || !func0.call(data, "sdk")) && (missing0 = "sdk") || (data.board === void 0 || !func0.call(data, "board")) && (missing0 = "board") || (data.mode === void 0 || !func0.call(data, "mode")) && (missing0 = "mode") || (data.permissions === void 0 || !func0.call(data, "permissions")) && (missing0 = "permissions")) {
            validate41.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 of Object.keys(data)) {
              if (!(key0 === "schemaVersion" || key0 === "runtime" || key0 === "sdk" || key0 === "board" || key0 === "mode" || key0 === "permissions" || key0 === "extensions")) {
                validate41.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.schemaVersion !== void 0 && func0.call(data, "schemaVersion")) {
                const _errs2 = errors;
                if ("1.0.0" !== data.schemaVersion) {
                  validate41.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "1.0.0" }, message: "must be equal to constant" }];
                  return false;
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.runtime !== void 0 && func0.call(data, "runtime")) {
                  let data1 = data.runtime;
                  const _errs3 = errors;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (typeof data1 === "string") {
                      if (func79(data1) > 17) {
                        validate41.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/maxLength", keyword: "maxLength", params: { limit: 17 }, message: "must NOT have more than 17 characters" }];
                        return false;
                      } else {
                        if (func79(data1) < 1) {
                          validate41.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                          return false;
                        } else {
                          if (!pattern5.test(data1)) {
                            validate41.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/pattern", keyword: "pattern", params: { pattern: "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$" }, message: 'must match pattern "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate41.errors = [{ instancePath: instancePath + "/runtime", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                  var valid0 = _errs3 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.sdk !== void 0 && func0.call(data, "sdk")) {
                    let data2 = data.sdk;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    if (errors === _errs7) {
                      if (typeof data2 === "string") {
                        if (func79(data2) > 17) {
                          validate41.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/maxLength", keyword: "maxLength", params: { limit: 17 }, message: "must NOT have more than 17 characters" }];
                          return false;
                        } else {
                          if (func79(data2) < 1) {
                            validate41.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                            return false;
                          } else {
                            if (!pattern5.test(data2)) {
                              validate41.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/pattern", keyword: "pattern", params: { pattern: "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$" }, message: 'must match pattern "^(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})\\.(?:0|[1-9][0-9]{0,4})$"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate41.errors = [{ instancePath: instancePath + "/sdk", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/version/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.board !== void 0 && func0.call(data, "board")) {
                      let data3 = data.board;
                      const _errs9 = errors;
                      const _errs10 = errors;
                      if (errors === _errs10) {
                        if (typeof data3 === "string") {
                          if (func79(data3) > 48) {
                            validate41.errors = [{ instancePath: instancePath + "/board", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/maxLength", keyword: "maxLength", params: { limit: 48 }, message: "must NOT have more than 48 characters" }];
                            return false;
                          } else {
                            if (func79(data3) < 1) {
                              validate41.errors = [{ instancePath: instancePath + "/board", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                              return false;
                            } else {
                              if (!pattern15.test(data3)) {
                                validate41.errors = [{ instancePath: instancePath + "/board", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9-]*$" }, message: 'must match pattern "^[a-z][a-z0-9-]*$"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate41.errors = [{ instancePath: instancePath + "/board", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/board/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                      var valid3 = _errs10 === errors;
                      if (valid3) {
                        const _errs12 = errors;
                        const _errs13 = errors;
                        if ("any" !== data3) {
                          const err0 = {};
                          if (vErrors === null) {
                            vErrors = [err0];
                          } else {
                            vErrors.push(err0);
                          }
                          errors++;
                        }
                        var valid4 = _errs13 === errors;
                        if (valid4) {
                          validate41.errors = [{ instancePath: instancePath + "/board", schemaPath: "#/properties/board/not", keyword: "not", params: {}, message: "must NOT be valid" }];
                          return false;
                        } else {
                          errors = _errs12;
                          if (vErrors !== null) {
                            if (_errs12) {
                              vErrors.length = _errs12;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                      }
                      var valid0 = _errs9 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.mode !== void 0 && func0.call(data, "mode")) {
                        let data4 = data.mode;
                        const _errs14 = errors;
                        if (!(data4 === "local" || data4 === "hybrid")) {
                          validate41.errors = [{ instancePath: instancePath + "/mode", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/mode/enum", keyword: "enum", params: { allowedValues: schema39.enum }, message: "must be equal to one of the allowed values" }];
                          return false;
                        }
                        var valid0 = _errs14 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.permissions !== void 0 && func0.call(data, "permissions")) {
                          let data5 = data.permissions;
                          const _errs16 = errors;
                          const _errs17 = errors;
                          if (errors === _errs17) {
                            if (Array.isArray(data5)) {
                              if (data5.length > 4) {
                                validate41.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/maxItems", keyword: "maxItems", params: { limit: 4 }, message: "must NOT have more than 4 items" }];
                                return false;
                              } else {
                                if (data5.length < 0) {
                                  validate41.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/minItems", keyword: "minItems", params: { limit: 0 }, message: "must NOT have fewer than 0 items" }];
                                  return false;
                                } else {
                                  var valid7 = true;
                                  const len0 = data5.length;
                                  for (let i0 = 0; i0 < len0; i0++) {
                                    let data6 = data5[i0];
                                    const _errs19 = errors;
                                    if (!(data6 === "signal.wifi" || data6 === "signal.subghz" || data6 === "player.sd" || data6 === "controller.input")) {
                                      validate41.errors = [{ instancePath: instancePath + "/permissions/" + i0, schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/items/enum", keyword: "enum", params: { allowedValues: schema40.items.enum }, message: "must be equal to one of the allowed values" }];
                                      return false;
                                    }
                                    var valid7 = _errs19 === errors;
                                    if (!valid7) {
                                      break;
                                    }
                                  }
                                  if (valid7) {
                                    let i1 = data5.length;
                                    let j0;
                                    if (i1 > 1) {
                                      outer0: for (; i1--; ) {
                                        for (j0 = i1; j0--; ) {
                                          if (func27(data5[i1], data5[j0])) {
                                            validate41.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" }];
                                            return false;
                                            break outer0;
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            } else {
                              validate41.errors = [{ instancePath: instancePath + "/permissions", schemaPath: "https://raw.githubusercontent.com/gl0wa/flippercast-sdk/main/schemas/1.0.0/common.json#/$defs/permissions/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                              return false;
                            }
                          }
                          var valid0 = _errs16 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.extensions !== void 0 && func0.call(data, "extensions")) {
                            const _errs20 = errors;
                            if (!validate42(data.extensions, { instancePath: instancePath + "/extensions", parentData: data, parentDataProperty: "extensions", rootData, dynamicAnchors })) {
                              vErrors = vErrors === null ? validate42.errors : vErrors.concat(validate42.errors);
                              errors = vErrors.length;
                            }
                            var valid0 = _errs20 === errors;
                          } else {
                            var valid0 = true;
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          validate41.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate41.errors = vErrors;
      return errors === 0;
    }
    validate41.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
  }
});

// src/sdk.js
var import_validators = __toESM(require_validators(), 1);

// node_modules/@noble/hashes/_u64.js
var fromNumH = (n) => n / 2 ** 32 | 0;
var fromNumL = (n) => n >>> 0;
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? `"${title}" ` : "";
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function aexists(instance, checkFinished = true) {
  if (checkFinished !== true && checkFinished !== false)
    throw new TypeError('"checkFinished" expected boolean, got type=' + typeof checkFinished);
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  const batch = [];
  let hex = "";
  for (const byte of bytes) {
    batch.push(hexes[byte]);
    if (batch.length === 4096) {
      hex += batch.join("");
      batch.length = 0;
    }
  }
  return hex + batch.join("");
}
function _wrapShortHash(stateful, maxLen, direct, onlyDefaultOpts = false) {
  const U8_PROTOTYPE = Uint8Array.prototype;
  const GET_PROTOTYPE = Object.getPrototypeOf;
  const IS_VIEW = ArrayBuffer.isView;
  const HAS_OWN = Object.prototype.hasOwnProperty;
  const GET_TAG = Object.getOwnPropertyDescriptor(GET_PROTOTYPE(U8_PROTOTYPE), Symbol.toStringTag).get;
  const oneShot = (msg, opts) => (
    // These intrinsic checks cannot invoke input-controlled code: Proxies fail isView before
    // getPrototypeOf, while subclasses, Buffer, cross-realm views, and forged metadata stay on the
    // stateful path. Passing all checks guarantees a plain Uint8Array, so abytes(msg) is skipped.
    onlyDefaultOpts && opts !== void 0 || !IS_VIEW(msg) || GET_PROTOTYPE(msg) !== U8_PROTOTYPE || GET_TAG.call(msg) !== "Uint8Array" || HAS_OWN.call(msg, "length") || HAS_OWN.call(msg, "buffer") || HAS_OWN.call(msg, "byteOffset") || HAS_OWN.call(msg, "byteLength") || msg.length > maxLen ? stateful(msg, opts) : direct(msg, msg.length)
  );
  return Object.freeze(Object.assign(oneShot, stateful));
}
function _initHasher(hashC, hashCons, info) {
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  if (info)
    Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function _createHasher(hashCons, info) {
  const hashC = (msg, opts) => {
    const h = hashCons(opts);
    try {
      return h.update(msg).digest();
    } catch (error) {
      h.destroy();
      throw error;
    }
  };
  return _initHasher(hashC, hashCons, info);
}
var oidNist = (suffix) => ({
  // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
  // Larger suffix values would need base-128 OID encoding and a different length byte.
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/@noble/hashes/_md.js
var HashMD = class {
  constructor(blockLen, outputLen, padOffset, isLE) {
    __publicField(this, "blockLen");
    __publicField(this, "outputLen");
    __publicField(this, "canXOF", false);
    __publicField(this, "padOffset");
    __publicField(this, "isLE");
    // For partial updates less than block size
    __publicField(this, "buffer");
    __publicField(this, "view");
    __publicField(this, "finished", false);
    __publicField(this, "length", 0);
    __publicField(this, "pos", 0);
    __publicField(this, "destroyed", false);
    anumber(blockLen, "blockLen");
    anumber(outputLen, "outputLen");
    anumber(padOffset, "padOffset");
    abool(isLE, "isLE");
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        if (len - pos < 2 * blockLen && data.byteLength - pos >= blockLen) {
          buffer.set(len === blockLen ? data : data.subarray(pos, pos + blockLen));
          this.process(view, 0);
          buffer.fill(0);
          pos += blockLen;
          processed = true;
          continue;
        }
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0, p = 0; i < outLen; i++, p += 4) {
      const w = state[i];
      if (isLE) {
        out[p] = w;
        out[p + 1] = w >>> 8;
        out[p + 2] = w >>> 16;
        out[p + 3] = w >>> 24;
      } else {
        out[p] = w >>> 24;
        out[p + 1] = w >>> 16;
        out[p + 2] = w >>> 8;
        out[p + 3] = w;
      }
    }
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
function _primeRoots(out, fn, check) {
  let h = 0;
  for (let p = 2, i = 0; i < out.length; p++) {
    let d = 2;
    while (p % d)
      d++;
    if (d === p) {
      const w = fn(p) % 1 * 2 ** 32 | 0;
      out[i++] = w;
      h = (h << 5) - h + w | 0;
    }
  }
  if (h !== check)
    throw new Error("invalid SHA2 constants");
  return out;
}
var SHA256_IV = /* @__PURE__ */ _primeRoots(
  /* @__PURE__ */ new Uint32Array(8),
  Math.sqrt,
  -1516613119
);

// node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ _primeRoots(
  /* @__PURE__ */ new Int32Array(64),
  Math.cbrt,
  -366505483
);
var SHA256_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
var sha256OneShotBusy = false;
function setBig32(out, pos, word) {
  out[pos] = word >>> 24;
  out[pos + 1] = word >>> 16;
  out[pos + 2] = word >>> 8;
  out[pos + 3] = word;
}
var SHA256_S = /* @__PURE__ */ new Int32Array(8);
function sha256Compress(S, W) {
  let A = S[0], B = S[1], C = S[2], D = S[3], E = S[4], F = S[5], G = S[6], H = S[7];
  let T1 = 0, T2 = 0;
  for (let i = 0; i < 64; i += 2) {
    const j = i & 15;
    let w0 = W[j];
    if (i >= 16) {
      const W15 = W[j + 1 & 15], W2 = W[j + 14 & 15];
      w0 = (w0 + ((W15 >>> 7 | W15 << 25) ^ (W15 >>> 18 | W15 << 14) ^ W15 >>> 3) | 0) + (W[j + 9 & 15] + ((W2 >>> 17 | W2 << 15) ^ (W2 >>> 19 | W2 << 13) ^ W2 >>> 10) | 0) | 0;
      W[j] = w0;
    }
    T1 = ((H + SHA256_K[i] | 0) + w0 | 0) + (G ^ E & (F ^ G)) | 0;
    T1 = T1 + ((E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7)) | 0;
    T2 = ((A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10)) + (A & B ^ C & (A ^ B)) | 0;
    H = G;
    G = F;
    F = E;
    E = D + T1 | 0;
    D = C;
    C = B;
    B = A;
    A = T1 + T2 | 0;
    const j1 = i + 1 & 15;
    let w1 = W[j1];
    if (i >= 16) {
      const W15 = W[j1 + 1 & 15], W2 = W[j1 + 14 & 15];
      w1 = (w1 + ((W15 >>> 7 | W15 << 25) ^ (W15 >>> 18 | W15 << 14) ^ W15 >>> 3) | 0) + (W[j1 + 9 & 15] + ((W2 >>> 17 | W2 << 15) ^ (W2 >>> 19 | W2 << 13) ^ W2 >>> 10) | 0) | 0;
      W[j1] = w1;
    }
    T1 = ((H + SHA256_K[i + 1] | 0) + w1 | 0) + (G ^ E & (F ^ G)) | 0;
    T1 = T1 + ((E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7)) | 0;
    T2 = ((A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10)) + (A & B ^ C & (A ^ B)) | 0;
    H = G;
    G = F;
    F = E;
    E = D + T1 | 0;
    D = C;
    C = B;
    B = A;
    A = T1 + T2 | 0;
  }
  S[0] = A + S[0] | 0;
  S[1] = B + S[1] | 0;
  S[2] = C + S[2] | 0;
  S[3] = D + S[3] | 0;
  S[4] = E + S[4] | 0;
  S[5] = F + S[5] | 0;
  S[6] = G + S[6] | 0;
  S[7] = H + S[7] | 0;
}
function sha256OneShotCore(input, len, IV, outputLen, W, S) {
  S.set(IV);
  for (let start = 0; ; start += 64) {
    const blockLen = Math.min(64, Math.max(0, len - start));
    let pos = 0;
    for (; pos + 4 <= blockLen; pos += 4) {
      const offset = start + pos;
      W[pos >>> 2] = input[offset] << 24 | input[offset + 1] << 16 | input[offset + 2] << 8 | input[offset + 3];
    }
    for (let i = pos >>> 2; i < 16; i++)
      W[i] = 0;
    let word = 0;
    let shift = 24;
    for (; pos < blockLen; pos++, shift -= 8)
      word |= input[start + pos] << shift;
    if (len >= start && blockLen < 64)
      W[pos >>> 2] = word | 128 << shift;
    const last = len - start < 56;
    if (last)
      W[15] = len * 8;
    sha256Compress(S, W);
    if (last)
      break;
  }
  const out = new Uint8Array(outputLen);
  for (let pos = 0; pos < outputLen; pos += 4)
    setBig32(out, pos, S[pos >>> 2]);
  return out;
}
function sha256HashOneShot(input, len, IV, outputLen) {
  const shared = !sha256OneShotBusy;
  const W = shared ? SHA256_W : new Int32Array(16);
  const S = shared ? SHA256_S : new Int32Array(8);
  if (shared)
    sha256OneShotBusy = true;
  try {
    return sha256OneShotCore(input, len, IV, outputLen, W, S);
  } finally {
    for (let i = 0; i < 16; i++)
      W[i] = 0;
    for (let i = 0; i < 8; i++)
      S[i] = 0;
    if (shared)
      sha256OneShotBusy = false;
  }
}
function sha256Wrap(stateful, IV) {
  const outputLen = stateful.outputLen;
  return _wrapShortHash(stateful, 119, (input, len) => sha256HashOneShot(input, len, IV, outputLen));
}
var SHA2_32B = class extends HashMD {
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    // Chaining value in one Int32Array(8), updated in place by the shared sha256Compress().
    __publicField(this, "S");
    const S = new Int32Array(8);
    S.set(IV);
    this.S = S;
  }
  get() {
    return this.S;
  }
  _cloneInto(to) {
    (to || (to = new this.constructor())).S.set(this.S);
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getInt32(offset, false);
    sha256Compress(this.S, SHA256_W);
  }
  roundClean() {
    for (let i = 0; i < 16; i++)
      SHA256_W[i] = 0;
  }
  destroy() {
    this.destroyed = true;
    this.buffer.fill(0);
    for (let i = 0; i < 8; i++)
      this.S[i] = 0;
  }
};
var _SHA256 = class extends SHA2_32B {
  constructor() {
    super(32, SHA256_IV);
  }
};
var sha256 = /* @__PURE__ */ sha256Wrap(
  /* @__PURE__ */ _createHasher(() => new _SHA256(), /* @__PURE__ */ oidNist(1)),
  SHA256_IV
);

// src/sdk.js
var limits = Object.freeze({
  package: 16384,
  manifest: 16384,
  release: 16384,
  capabilities: 16384,
  catalog: 262144
});
var supported = "1.0.0";
function checkKind(kind) {
  if (typeof kind !== "string" || !Object.hasOwn(limits, kind)) {
    throw new Error("Expected kind " + Object.keys(limits).join(", "));
  }
}
function decode(text) {
  const value = JSON.parse(text);
  const stack = [];
  for (const match of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[{}[\]]|-?[0-9][0-9.eE+-]*/g)) {
    const [token, colon] = match;
    switch (token[0]) {
      case "{":
      case "[":
        if (stack.length >= 12) throw new Error("JSON nesting exceeds 12");
        stack.push(/* @__PURE__ */ new Set());
        break;
      case "}":
      case "]":
        stack.pop();
        break;
      case '"': {
        const string = JSON.parse(colon ? token.slice(0, -colon.length) : token);
        if (/[\uD800-\uDFFF]/u.test(string)) throw new Error("Unpaired Unicode surrogate");
        if (colon) {
          const keys = stack[stack.length - 1];
          if (keys.has(string)) throw new Error("Duplicate JSON key");
          keys.add(string);
        }
        break;
      }
      default:
        if (!/^(0|[1-9][0-9]*)$/.test(token) || !Number.isSafeInteger(Number(token))) {
          throw new Error("Expected unsigned decimal integer");
        }
    }
  }
  return value;
}
function schemaError({ instancePath, keyword, params, message }) {
  const path = instancePath || "/";
  if (keyword === "const" && path.endsWith("/schemaVersion")) {
    return path + " unsupported schema version, expected " + supported;
  }
  if (keyword === "enum") {
    return path + " expected one of " + JSON.stringify(params.allowedValues);
  }
  if (keyword === "additionalProperties") {
    return path + " unexpected property " + JSON.stringify(params.additionalProperty.slice(0, 64));
  }
  return path + " " + message;
}
function inspect(kind, value) {
  checkKind(kind);
  if (value && Object.hasOwn(value, "schemaVersion") && value.schemaVersion !== supported) {
    return ["/schemaVersion unsupported schema version, expected " + supported];
  }
  const check = import_validators.default[kind];
  if (!check(value)) return check.errors.map(schemaError);
  const errors = [];
  if (kind === "catalog") {
    const ids = /* @__PURE__ */ new Set();
    const paths = /* @__PURE__ */ new Set();
    for (const [i, release] of value.releases.entries()) {
      if (ids.has(release.manifest.id)) errors.push("/releases/" + i + " duplicate app ID");
      if (paths.has(release.path)) errors.push("/releases/" + i + " duplicate path");
      paths.add(release.path);
      ids.add(release.manifest.id);
    }
  }
  return errors;
}
function assertValid(kind, value) {
  const errors = inspect(kind, value);
  if (errors.length) throw new Error(errors.join("\n"));
  return value;
}
function parse(kind, bytes) {
  checkKind(kind);
  if (!(bytes instanceof Uint8Array) || bytes.byteLength > limits[kind]) {
    throw new Error("Expected Uint8Array up to " + limits[kind] + " bytes");
  }
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  return assertValid(kind, decode(text));
}
function validate(kind, value) {
  try {
    const errors = inspect(kind, value);
    if (!errors.length) parse(kind, new TextEncoder().encode(JSON.stringify(value)));
    return { valid: !errors.length, errors };
  } catch (error) {
    return { valid: false, errors: [error.message] };
  }
}
function satisfies(version, range) {
  const [major, minor, patch] = version.split(".").map(Number);
  const [base, minMinor, minPatch] = range.slice(1).split(".").map(Number);
  return major === base && (minor > minMinor || minor === minMinor && patch >= minPatch);
}
function compatibility(manifest, capabilities) {
  assertValid("manifest", manifest);
  assertValid("capabilities", capabilities);
  const reasons = [];
  for (const key of ["runtime", "sdk"]) {
    if (!satisfies(capabilities[key], manifest[key])) reasons.push(key + " requires " + manifest[key]);
  }
  if (!manifest.modes.includes(capabilities.mode)) reasons.push("Unsupported mode " + capabilities.mode);
  if (!manifest.boards.includes("any") && !manifest.boards.includes(capabilities.board)) {
    reasons.push("Unsupported board " + capabilities.board);
  }
  for (const p of manifest.permissions) {
    if (!capabilities.permissions.includes(p)) reasons.push("Missing capability " + p);
  }
  return reasons;
}
async function makeRelease(bytes, path) {
  const { manifest } = parse("package", bytes);
  return assertValid("release", {
    schemaVersion: supported,
    manifest,
    path,
    size: bytes.byteLength,
    sha256: bytesToHex(sha256(bytes))
  });
}
function equal(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  return Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]));
}
async function verifyPackage(bytes, release) {
  assertValid("release", release);
  if (!(bytes instanceof Uint8Array) || bytes.byteLength !== release.size) throw new Error("Size mismatch");
  if (bytesToHex(sha256(bytes)) !== release.sha256) throw new Error("SHA-256 mismatch");
  const pkg = parse("package", bytes);
  if (!equal(pkg.manifest, release.manifest)) throw new Error("Manifest mismatch");
  return pkg;
}
export {
  compatibility,
  limits,
  makeRelease,
  parse,
  validate,
  verifyPackage
};
