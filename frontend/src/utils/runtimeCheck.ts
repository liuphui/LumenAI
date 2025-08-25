// Runtime environment checks
export const checkRuntimeEnvironment = () => {
  const checks = {
    hermes: typeof HermesInternal !== 'undefined',
    metro: typeof __DEV__ !== 'undefined',
    reactNative: typeof navigator !== 'undefined' && navigator.product === 'ReactNative',
    jsEngine: (() => {
      if (typeof HermesInternal !== 'undefined') return 'hermes';
      if (typeof global !== 'undefined' && (global as any)._v8runtime) return 'v8';
      return 'jsc';
    })(),
    timestamp: Date.now(),
  };

  console.log('🔍 Runtime Environment Check:', checks);
  return checks;
};

export const waitForRuntimeReady = (timeout = 5000): Promise<boolean> => {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    const checkInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      
      // Check if basic runtime features are available
      const isReady = 
        typeof global !== 'undefined' &&
        typeof setTimeout !== 'undefined' &&
        typeof console !== 'undefined' &&
        typeof JSON !== 'undefined';

      if (isReady || elapsed >= timeout) {
        clearInterval(checkInterval);
        console.log(`⏱️ Runtime ready check completed in ${elapsed}ms. Ready: ${isReady}`);
        resolve(isReady);
      }
    }, 50);
  });
};
