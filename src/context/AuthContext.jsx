import { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "../firebase/firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [permissions, setPermissions] = useState([]); 
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setRole(data.role); // Verify this is exactly "superadmin" in Firebase
            setPermissions(data.permissions || []); 
          } else {
            setRole("user");
            setPermissions(["/shop", "/orders", "/cart"]); 
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setRole("user");
          setPermissions(["/shop"]);
        }
      } else {
        setUser(null);
        setRole(null);
        setPermissions([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  /**
   * UPDATED DYNAMIC ACCESS CHECKER
   * Checks both the Master Switch (status) and Role-specific access.
   */
  const canPerform = (buttonId, buttonSecurityData) => {
    if (!user || !role) return false;
    
    // 1. MASTER OVERRIDE: Superadmin is NEVER locked out
    if (role === 'superadmin') return true; 

    // 2. SAFETY CHECK: If security data hasn't loaded yet, default to false
    if (!buttonSecurityData || !buttonSecurityData[buttonId]) return false;

    const config = buttonSecurityData[buttonId];

    // 3. CHECK GLOBAL BLOCK: If button is blocked on Page 2
    if (config.status === 'BLOCK') return false;

    // 4. CHECK AUTHORIZED ROLES: Is user's specific role checked?
    return config.authorizedRoles?.includes(role);
  };

  return (
    <AuthContext.Provider value={{ user, role, permissions, canPerform, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);