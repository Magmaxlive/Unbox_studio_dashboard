import { createContext,useCallback,useContext,useEffect,useState,useRef, type ReactNode } from "react";
import * as authApi from '../api/auth'
import { type AuthUser } from "../api/auth";
import { setSessionEndedHandler, type SessionEndReason } from "../api/axios";

// contextvalue type

interface AuthContextValue{
    user : AuthUser | null;
    isLoading : boolean;
    isAuthenticated : boolean;
    login : (email:string,password:string) => Promise<void>;
    refreshUser : () => Promise<void>;
    logout : () => Promise<void>;
    // why the user was just logged out (shown on the login page);
    sessionNotice : string | null ;
    clearSessionNotice : () => void;
}

// auth variable
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// authprovider props type
interface AuthProviderProps {
    children : ReactNode
}

export function AuthProvider({children}:AuthProviderProps){
    const [user,setUser] = useState <AuthUser | null>(null)
    const [isLoading,setIsloading] = useState(true)
    const [sessionNotice,setSessionNotice] = useState<string | null>(null);
    const clearSessionNotice = useCallback(()=>setSessionNotice(null),[]);

    // the interceptor may report an ended session at any time;
    // only explain it to someone who was actually logged in
    const userRef = useRef<AuthUser | null>(null);
    useEffect(()=>{ userRef.current = user; },[user]);


        // true from the moment a logged-in session ends until the next login,
    // so later reports in the same burst can still refine the message
    const sessionEndedRef = useRef(false);

    useEffect(()=>{
        const messages : Record<SessionEndReason,string> = {
            expired : 'Your session has ended. Please log in again.',
            account_deactivated : 'This account has been deactivated. Contact the Unbox team if you think this is a mistake.',
            pending_approval : 'Your application is waiting for approval.'
        }

        setSessionEndedHandler((reason)=>{
            if (userRef.current) sessionEndedRef.current = true;

            if (sessionEndedRef.current) {
                // several requests can fail together; keep the most specific reason
                setSessionNotice((current)=>
                    reason === 'expired' && current ? current : messages[reason]);
            }
            setUser(null);
        });

        return ()=>setSessionEndedHandler(null);
    },[]);


    // setting current user
    const refreshUser = useCallback(async ()=>{
        const currentUser = await authApi.getCurrentUser();
        setUser(currentUser as AuthUser)
    },[])

    useEffect(()=>{
        let active = true;

        async function restoreSession() {
            try {
                const currentUser = await authApi.getCurrentUser()

                if (active){
                    setUser (currentUser as AuthUser)
                }
            } catch {
                if (active){
                    setUser(null)
                }
            }finally{
                if (active){
                    setIsloading(false)
                }
            }
        }

        void restoreSession();

        return ()=>{
            active = false
        }
    },[]);


    // login
    const login = useCallback(
        async(email:string,password:string) => {
            setSessionNotice(null);
            sessionEndedRef.current = false;
            await authApi.login(email,password);
            await refreshUser();
    },[refreshUser])

    // logout
    const logout = useCallback(
        async() => {
            try {
                await authApi.logout();
            } finally {
                setUser(null)
            }
    },[]);

    const value : AuthContextValue = {
        user,
        isLoading,
        isAuthenticated: user !== null,
        login,
        logout,
        refreshUser,
        sessionNotice,
        clearSessionNotice
    };

    return(
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(){
    const context = useContext(AuthContext);

    if (!context){
        throw new Error ('useAuth must be used inside Authprovider')
    }

    return context;
}