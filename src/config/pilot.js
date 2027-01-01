// Fail closed on incomplete pilot settings. Use separate persistence namespaces.
export function pilotConfig({ mode, local, demo, projectId, apiKey, appId }, productionKey) {
  if (!mode) {
    if (projectId || apiKey || appId) throw Error("Pilot settings require EXPO_PUBLIC_RIFQ_PILOT");
    return null;
  }
  if (demo) throw Error("Disable JSON demo mode for the Firebase pilot");
  if (mode === "local" && local)
    return { projectId: "demo-rifq-pilot", apiKey: "demo-rifq-pilot", appId: "demo-rifq-pilot" };
  if (mode !== "hosted" || local || !/^rifq-pilot-[a-z0-9-]{3,19}$/.test(projectId || "") ||
      !apiKey || apiKey === productionKey || !appId)
    throw Error("Select a separate rifq-pilot-* project and its own web app configuration");
  return { projectId, apiKey, appId, authDomain: projectId + ".firebaseapp.com" };
}
