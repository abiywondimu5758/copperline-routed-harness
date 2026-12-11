export function summarizeStatuses(records) {
  const result = { success: 0, clientError: 0, serverError: 0 };
  for (const record of records) {
    const status = record?.status;
    if (typeof status !== 'number' || !Number.isInteger(status)) continue;
    if (status >= 200 && status <= 299) result.success++;
    else if (status >= 400 && status <= 499) result.clientError++;
    else if (status >= 500 && status <= 599) result.serverError++;
  }
  return result;
}
