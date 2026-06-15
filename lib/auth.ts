export const isAuthenticated = (): boolean => {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem("tlAuthOk") === "1";
};

export const loginWithPin = async (pin: string): Promise<boolean> => {
  try {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (res.ok) {
      const data = await res.json() as { success: boolean };
      if (data.success) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("tlAuthOk", "1");
        }
        return true;
      }
    }
  } catch (err) {
    console.error("Auth error:", err);
  }
  return false;
};

export const logout = (): void => {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem("tlAuthOk");
  }
};
