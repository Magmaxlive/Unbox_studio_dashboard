import { useState,useEffect,useRef } from "react"
import { Link,useSearchParams } from "react-router-dom"
import { CheckCircle,Loader2,XCircle } from "lucide-react"
import AuthCard ,{authButtonClass,authErrorClass,authFieldClass,authLabelClass,authLinkClass} from "../AuthCard"
import { resendVerification,verifyEmail } from "../../../api/auth"
import { getApiErrorMessage } from "../../../utlis/apiErros"

type State = 'verifying' | 'done' | 'failed';

const verifyEmailPage = () => {
    const [searchParams] = useSearchParams();
    const [state,setState] = useState<State>('verifying');
    const [message,setMessage] = useState('');
    const [email,setEmail] = useState('');
    const [resent,setResent] = useState(false);
    const startedRef = useRef(false); // react dev mode runs effects twice

    useEffect(()=>{
        if (startedRef.current) return;
        startedRef.current = true;

        const uid = searchParams.get('uid') ?? '';
        const token = searchParams.get('token') ?? '';

        verifyEmail(uid,token)
            .then((result)=>{setMessage(result.detail); setState('done'); })
            .catch((error)=>{
                setMessage(getApiErrorMessage(error,'This link is invalid or has expired.'));
                setState('failed');
            });
    },[searchParams])

    const handleResend = async (event:React.FormEvent) => {
        event.preventDefault();
        if (!email.trim()) return ;
        try{
            await resendVerification(email.trim());
        }finally{
            setResent(true);
        }
    }

    if (state === 'verifying'){
        return(
            <AuthCard title="Confirming you email">
                <div className="my-10 flex justify-center"><Loader2 size={32} className="animate-spin text-neutral-400" /></div>
            </AuthCard>
        )
    }

    if (state === 'done'){
        return (
            <AuthCard title="Email confirmed" >
                <div className="my-6 flex flex-col items-center gap-4 text-center">
                    <CheckCircle size={40} className="text-green-400" />
                    <p className="text-sm leading-6 text-neutral-300">{message}</p>
                    <p className="text-xs text-neutral-500">we'll email you once your application has been reviewed.</p>
                </div>
                <p className="text-center text-sm"><Link to='/login' className={authLinkClass}>Go to log in</Link></p>
            </AuthCard>
        )
    }

  return (
    <AuthCard title="Link not valid">
        <div className="my-6 flex flex-col items-center gap-4 text-center">
            <XCircle size={40} className="text-red-400" />
            <p className="text-sm leading-6 text-neutral-300">{message}</p>
        </div>

        {resent ? (
            <p className="text-center text-sm text-neutral-300">
                If there's an unconfirmed application for that email, a new link is on its way.
            </p>
        ) : (
            <form onSubmit={handleResend} className="space-y-3">
                <label htmlFor="resend-email" className="block text-sm text-neutral-300">Get a new link :</label>
                <input 
                    type="email"
                    id="resend-email"
                    value={email}
                    onChange={(e)=>setEmail(e.target.value)}
                    placeholder="your@example.com"
                    autoComplete="email"
                    className={authFieldClass} />

                    <button type="submit" className={authButtonClass}>Send a new link</button>
            </form>
        )}

        <p className="mt-6 text-center text-sm"><Link to="/login" className={authLinkClass}>Back to log in</Link></p>
      
    </AuthCard>
  )
}

export default verifyEmailPage
