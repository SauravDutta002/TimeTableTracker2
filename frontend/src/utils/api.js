export const SERVER_DOWN = "Can't reach the app's server right now. Try again later";

/** A stopped or sleeping host answers with an HTML page, which isn't an API reply. */
export async function readJson(response) {
  try {
    return await response.json();
  } catch {
    throw new Error(SERVER_DOWN);
  }
}
