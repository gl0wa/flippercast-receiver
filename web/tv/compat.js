// Some Cast WebViews predate ES2022. The SDK calls this during the first card render.
if (typeof Object.hasOwn !== 'function') {
  Object.defineProperty(Object, 'hasOwn', {
    configurable: true, writable: true,
    value(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
  });
}
