import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle, Loader2, XCircle } from 'lucide-react'
import AuthCard, { authLinkClass } from '../AuthCard'
import { confirmEmailChange } from '../../../api/auth'
import { getApiErrorMessage } from '../../../utlis/apiErros'
import { useAuth } from '../../../contexts/AuthContext'

const ConfirmEmailChangePage = () => {
    const [searchParams] = useSearchParams();
    const { isAuthenticated, refreshUser } = useAuth();
    const [state, setState] = useState<'working' | 'done' | 'failed'>('working');
    const [message, setMessage] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const startedRef = useRef(false);   // React dev mode runs effects twice

    useEffect(()=>{
        if (startedRef.current) return;
        startedRef.current = true;

        confirmEmailChange(searchParams.get('token') ?? '')
            .then(async (result)=>{
                setNewEmail(result.email);
                setState('done');
                // logged in here: show the new email straight away
                if (isAuthenticated) await refreshUser().catch(()=>{});
            })
            .catch((error)=>{
                setMessage(getApiErrorMessage(error, 'This link is invalid, has expired, or has already been used.'));
                setState('failed');
            });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    },[])

    if (state === 'working') {
        return (
            <AuthCard title="Confirming your new email">
                <div className="my-10 flex justify-center"><Loader2 size={32} className="animate-spin text-neutral-400" /></div>
            </AuthCard>
        )
    }

    if (state === 'done') {
        return (
            <AuthCard title="Email changed">
                <div className="my-6 flex flex-col items-center gap-4 text-center">
                    <CheckCircle size={40} className="text-green-400" />
                    <p className="text-sm text-neutral-300">
                        Your Unbox email is now <span className="font-semibold text-white">{newEmail}</span>. Use it the next time you log in.
                    </p>
                </div>
                <p className="text-center text-sm">
                    <Link to={isAuthenticated ? '/settings' : '/login'} className={authLinkClass}>
                        {isAuthenticated ? 'Back to settings' : 'Go to log in'}
                    </Link>
                </p>
            </AuthCard>
        )
    }

    return (
        <AuthCard title="Link not valid">
            <div className="my-6 flex flex-col items-center gap-4 text-center">
                <XCircle size={40} className="text-red-400" />
                <p className="text-sm text-neutral-300">{message}</p>
                <p className="text-xs text-neutral-500">You can request a new link from Settings.</p>
            </div>
            <p className="text-center text-sm">
                <Link to={isAuthenticated ? '/settings' : '/login'} className={authLinkClass}>
                    {isAuthenticated ? 'Back to settings' : 'Go to log in'}
                </Link>
            </p>
        </AuthCard>
    )
}

export default ConfirmEmailChangePage