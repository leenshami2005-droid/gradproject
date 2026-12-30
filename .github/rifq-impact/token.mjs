// Direct federation. No service account or stored credentials.
export async function accessToken() {
  const audience = "//iam.googleapis.com/projects/354054979043/locations/global/workloadIdentityPools/rifq-impact/providers/github";
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set("audience", audience);
  const oidc = await fetch(url, {
    headers: { Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN },
  });
  if (!oidc.ok) throw Error("GitHub OIDC " + oidc.status);
  const response = await fetch("https://sts.googleapis.com/v1/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      audience,
      grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
      requestedTokenType: "urn:ietf:params:oauth:token-type:access_token",
      scope: "https://www.googleapis.com/auth/datastore",
      subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
      subjectToken: (await oidc.json()).value,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw Error("STS " + response.status + " " + data.error);
  return data.access_token;
}
