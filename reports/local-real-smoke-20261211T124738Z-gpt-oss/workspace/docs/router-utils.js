export function summarizeStatuses(records) {
  const result = { success: 0, clientError: 0, serverError: 0 };
  for (const record of records) {
    const status = record?.status;
    if (Number.isInteger(status) && status >= 200 && status <= 299) {
      result.success++;
    } else if (Number.isInteger(status) && status >= 400 && status <= 499) {
      result.clientError++;
    } else if (Number.isInteger(status) && status >= 500 && status <= 599) {
      result.serverError++;
    }
  }
  return result;
}
