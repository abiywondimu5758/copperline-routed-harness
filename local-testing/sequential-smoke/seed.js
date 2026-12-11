export function summarizeStatuses(records) {
  const result = { success: 0, clientError: 0, serverError: 0 };
  for (const record of records) {
    const status = record?.status;
    if (status >= 200 && status <= 300) result.success++;
    else if (status >= 400 && status <= 500) result.clientError++;
    else if (status > 500 && status < 600) result.serverError++;
  }
  return result;
}
