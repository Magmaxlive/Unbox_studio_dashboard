import React, { useEffect,useState } from "react"
import { toast } from "sonner"
import { useAuth } from "../../../contexts/AuthContext"
import { changePassword,updateProfile } from "../../../api/auth"
import { getApiErrorMessage,getFieldErrors } from "../../../utlis/apiErros"
import { object } from "zod"

const cardClass = "rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700"
const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-900 disabled:bg-gray-50 disabled:text-gray-500"
const errorClass = "mt-1.5 text-xs text-red-600"
const buttonClass = "cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"

const Profilecard = () => {
    const { user, refreshUser } = useAuth();
    const [name,setName] = useState(user?.name ?? '');
    const [error,setError] = useState('');
    const [isSaving,setIsSaving] = useState(false);

    useEffect(()=>{ setName(user?.name ?? ''); },[user?.name]);

    const unchanged = name.trim() === (user?.name ?? '');

    const handleSubmit = async (event:React.FormEvent) => {
        event.preventDefault();
        setError('');
        if (!name.trim()) { setError('Please enter your name'); return; }

        setIsSaving(true);
        try {
            await updateProfile(name.trim());
            await refreshUser();
            toast.success('Profile updated')
        } catch (error) {
            setError(getFieldErrors(error).name ?? getApiErrorMessage(error))
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
            <p className="mt-1 text-sm text-gray-500">How your name appears on your blogs and videos.</p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                    <label htmlFor="profile-name" className={labelClass}>Name</label>
                    <input id="profile-name" type="text" value={name} onChange={(e)=>setName(e.target.value)} maxLength={150} className={inputClass} />
                    {error && <p className={errorClass}>{error}</p> } 
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="profile-email" className={labelClass} >Email</label>
                        <input id="profile-email" type="email" value={user?.email ?? ''} disabled className={inputClass} />
                        <p className="mt-1.5 text-xs text-gray-500">Contact the Unbox team to change your email.</p>
                    </div>

                    <div>
                        <label htmlFor="profile-role" className={labelClass}>Role</label>
                        <input id="profile-role" type="text" value={user?.role === 'admin' ? 'Admin' : 'Contributor'} disabled className={inputClass} />
                    </div>
                    
                </div>
                <div className="flex justify-end">
                        <button type="submit" disabled={isSaving || unchanged} className={buttonClass}>
                            {isSaving ? 'Saving...' : 'Save profile'}
                        </button>
                    </div>
            </form>

        </section>
    )
}

const PasswordCard = () => {
    const [current,setCurrent] = useState('');
    const [next,setNext] = useState('');
    const [confirm,setConfirm] = useState('');
    const [errors,setErrors] = useState<Record<string,string>>({});
    const [isSaving,setIsSaving] = useState(false);

    const handleSubmit = async (event:React.FormEvent) => {
        event.preventDefault();

        const local : Record<string,string> = {};
        if (!current) local.current_password = 'Enter your current password';
        if (next.length < 8) local.new_password = 'Password should be at least 8 characters.';
        if (next !== confirm) local.confirm = "The passworods don't match .";
        if (Object.keys(local).length) {setErrors(local); return;}

        setErrors({});
        setIsSaving(true);

        try {
            await changePassword(current,next);
            setCurrent(''); setNext(''); setConfirm('');
            toast.success('Password changed. Other devices have been signed out.');
        } catch (error) {
            const fields = getFieldErrors(error)
            setErrors(Object.keys(fields).length ? fields : { form : getApiErrorMessage(error) });
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-900">Password</h2>
            <p className="mt-1 text-sm text-gray-500">Changing it sign out you on your other devices.</p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                    <label htmlFor="current-password" className={labelClass}>Current password</label>
                    <input type="password" id="current-password" autoComplete="current-password" value={current} onChange={(e)=>setCurrent(e.target.value)} className={inputClass}  />
                    {errors.current_password && <p className={errorClass}>{errors.current_password}</p> } 
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="new-password" className={labelClass}>New password</label>
                        <input type="password" id="new-password" autoComplete="new-password" value={next} onChange={(e)=>setNext(e.target.value)} className={inputClass}  />
                        {errors.new_password && <p className={errorClass}>{errors.new_password}</p> } 
                    </div>

                    <div>
                        <label htmlFor="confirm-password" className={labelClass}>Confirm new password</label>
                        <input type="password" id="confirm-password" autoComplete="new-password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} className={inputClass}  />
                        {errors.confirm && <p className={errorClass}>{errors.confirm}</p> } 
                    </div>
                </div>

                {errors.form && <p className="text-sm text-red-600" role="alert">{errors.form}</p> } 

                <div className="flex justify-end">
                    <button type="submit" disabled={isSaving} className={buttonClass}>
                        {isSaving ? 'Saving...' : 'Change password'}
                    </button>
                </div>

            </form>

        </section>
    )
}

const SettingsPage = () => {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Settings</h1>
            <Profilecard/>
            <PasswordCard/>
    </div>
  )
}

export default SettingsPage
