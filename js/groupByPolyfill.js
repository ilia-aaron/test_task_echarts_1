if (typeof Object.groupBy !== "function") {
  Object.groupBy = function (items, callbackFn) {
    const result = {};
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      // The callback return value is coerced to a string or symbol for the key
      const key = callbackFn(item, i);

      // Ensure the key exists in the result object, creating an array if not
      if (!result[key]) {
        result[key] = [];
      }
      // Push the original item into the corresponding group
      result[key].push(item);
    }
    // Object.groupBy returns an object with a null prototype to prevent property collisions
    return Object.assign(Object.create(null), result);
  };
}
