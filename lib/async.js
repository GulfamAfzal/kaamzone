export async function withTimeout(promise, milliseconds = 2500) {
  let timer;
  const guarded = Promise.resolve(promise).catch((error) => { throw error; });
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('OPERATION_TIMEOUT')), milliseconds);
  });
  try {
    return await Promise.race([guarded, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
