(() => {
  'use strict';

  // Vue 运行在页面的主世界，隔离世界里的 History 补丁收不到它的调用。
  for (const method of ['pushState', 'replaceState']) {
    const original = History.prototype[method];
    History.prototype[method] = function (...args) {
      const previousUrl = location.href;
      const result = Reflect.apply(original, this, args);
      if (location.href !== previousUrl) {
        window.dispatchEvent(new Event('xhs-focus:location'));
      }
      return result;
    };
  }
})();
