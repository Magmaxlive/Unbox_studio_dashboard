import React, { useState } from "react"
import { toast } from "sonner"
import { useAuth } from "../../../contexts/AuthContext"
import { changePassword,updateProfile,requestEmailChange } from "../../../api/auth"
import { getApiErrorMessage,getFieldErrors } from "../../../utlis/apiErros"
import { getRoleLabel } from "../../users/userRole"
import { TOUR_TARGETS } from '../../tour/tourSteps'
import { useTour } from '../../../contexts/TourContext'
import ReviewReasonsCard from '../ReviewReasonsCard'

// const cardClass = "rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700"
const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-900 disabled:bg-gray-50 disabled:text-gray-500"
const errorClass = "mt-1.5 text-xs text-red-600"
const buttonClass = "cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"

const Profilecard = () => {
    const { user, refreshUser } = useAuth();
    const [name,setName] = useState(user?.name ?? '');
    const [error,setError] = useState('');
    const [isSaving,setIsSaving] = useState(false);

    // follow the saved name when it changes (adjusted during render, not in an effect)
    const [savedName,setSavedName] = useState(user?.name);
    if (user?.name !== savedName) {
        setSavedName(user?.name);
        setName(user?.name ?? '');
    }

    const unchanged = name.trim() === (user?.name ?? '');

    const handleSubmit = async (event:React.FormEvent) => {
        event.preventDefault();
        setError('');
        if (!name.trim()) { setError('Please enter your name'); return; }

        setIsSaving(true);
        try {
            await updateProfile({name:name.trim()});
            await refreshUser();
            toast.success('Profile updated')
        } catch (error) {
            setError(getFieldErrors(error).name ?? getApiErrorMessage(error))
        } finally {
            setIsSaving(false);
        }
    }

    return (
       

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
                        <p className="mt-1.5 text-xs text-gray-500">Change it in the email section below.</p>
                    </div>

                    <div>
                        <label htmlFor="profile-role" className={labelClass}>{getRoleLabel(user?.role, user?.is_super_admin)}</label>
                        <input id="profile-role" type="text" value={user?.role === 'admin' ? 'Admin' : 'Contributor'} disabled className={inputClass} />
                    </div>
                    
                </div>
                <div className="flex justify-end">
                        <button type="submit" disabled={isSaving || unchanged} className={buttonClass}>
                            {isSaving ? 'Saving...' : 'Save profile'}
                        </button>
                    </div>
            </form>

       
    )
}

const EmailCard = () => {
    const { user } = useAuth();
    const [newEmail, setNewEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [sentMessage, setSentMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (event:React.FormEvent) => {
        event.preventDefault();

        const local : Record<string, string> = {};
        if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) local.new_email = 'Please enter a valid email address.';
        if (!password) local.current_password = 'Enter your current password.';
        if (Object.keys(local).length) { setErrors(local); return; }

        setErrors({});
        setIsSaving(true);
        try {
            const result = await requestEmailChange(newEmail.trim(), password);
            setSentMessage(result.detail);
            setNewEmail('');
            setPassword('');
        } catch (err) {
            const fields = getFieldErrors(err);
            setErrors(Object.keys(fields).length ? fields : { form : getApiErrorMessage(err) });
        } finally {
            setIsSaving(false);
        }
    }

    return (
       <>
            <p className="mt-1 text-sm text-gray-500">
                You log in with <span className="font-medium text-gray-800">{user?.email}</span>. To change it, we'll send a confirmation link to the new address.
            </p>

            {sentMessage ? (
                <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                    <p>{sentMessage}</p>
                    <button type="button" onClick={()=>setSentMessage('')} className="mt-2 cursor-pointer text-xs font-medium underline">
                        Use a different address
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="new-email" className={labelClass}>New email</label>
                            <input id="new-email" type="email" autoComplete="email" value={newEmail} onChange={(e)=>setNewEmail(e.target.value)} className={inputClass} />
                            {errors.new_email && <p className={errorClass}>{errors.new_email}</p>}
                        </div>
                        <div>
                            <label htmlFor="email-password" className={labelClass}>Current password</label>
                            <input id="email-password" type="password" autoComplete="current-password" value={password} onChange={(e)=>setPassword(e.target.value)} className={inputClass} />
                            {errors.current_password && <p className={errorClass}>{errors.current_password}</p>}
                        </div>
                    </div>

                    {errors.form && <p className="text-sm text-red-600" role="alert">{errors.form}</p>}

                    <div className="flex justify-end">
                        <button type="submit" disabled={isSaving} className={buttonClass}>
                            {isSaving ? 'Sending…' : 'Send confirmation link'}
                        </button>
                    </div>
                </form>
            )}
        </>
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

    )
}

// a settings section: heading on the left on wide screens, card on the right
// heading on the left on wide screens, card on the right; stacked on phones
const SettingsSection = ({ title, description, children, tourTarget }:{
    title : string; description : string; children : React.ReactNode; tourTarget? : string;
}) => (
    <div data-tour={tourTarget} className="grid gap-4 border-b border-gray-200 pb-8 last:border-0 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
        <div>
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">{children}</div>
    </div>
)

type EmailSetting = 'email_notifications' | 'admin_digest_emails';

const SettingSwitch = ({ setting, title, description, onMessage, offMessage }:{
    setting : EmailSetting;
    title : string;
    description : string;
    onMessage : string;
    offMessage : string;
}) => {
    const { user, refreshUser } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const enabled = user?.[setting] ?? true;
    const labelId = `${setting}-label`;

    const toggle = async () => {
        setIsSaving(true);
        try {
            await updateProfile({ [setting] : !enabled });
            await refreshUser();
            toast.success(!enabled ? onMessage : offMessage);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p id={labelId} className="text-sm font-medium text-gray-900">{title}</p>
                <p className="mt-1 text-sm text-gray-500">{description}</p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-labelledby={labelId}
                onClick={toggle}
                disabled={isSaving}
                className={`relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50 ${
                    enabled ? 'bg-blue-600' : 'bg-gray-300'
                }`}
            >
                <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
        </div>
    )
}

const NotificationsCard = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    return (
        <div className="space-y-6">
            <SettingSwitch
                setting="email_notifications"
                title="Email me about my blogs and videos"
                description="When something is published, needs changes, is removed, or a video can't be processed. You'll always see these in the bell."
                onMessage="Content emails turned on"
                offMessage="Content emails turned off"
            />

            {isAdmin && (
                <div className="border-t border-gray-100 pt-6">
                    <SettingSwitch
                        setting="admin_digest_emails"
                        title="Daily summary of what's waiting"
                        description={user?.is_super_admin
                            ? 'One email a day, only when content is waiting for review or new contributors are waiting for approval.'
                            : 'One email a day, only when content is waiting for review.'}
                        onMessage="Daily summary turned on"
                        offMessage="Daily summary turned off"
                    />
                </div>
            )}
        </div>
    )
}

// replays the feature tour (it also starts by itself on a first visit)
const TourCard = () => {
    const { startTour } = useTour();
    return (
        <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-gray-600">A short walk through the dashboard, page by page.</p>
            <button type="button" onClick={startTour} className={buttonClass}>
                Take the tour
            </button>
        </div>
    )
}

const SettingsPage = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    return (
    <div className="flex max-w-5xl flex-col gap-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Settings</h1>
        <SettingsSection title="Profile" description="How your name appears on your blogs and videos.">
            <Profilecard />
        </SettingsSection>
        <SettingsSection title="Email" description="Used to log in, and for messages from Unbox.">
            <EmailCard />
        </SettingsSection>
        <SettingsSection title="Password" description="Changing it signs you out on your other devices.">
            <PasswordCard />
        </SettingsSection>

        <SettingsSection title="Notifications" description="Choose how Unbox tells you about your content." tourTarget={TOUR_TARGETS.settingsNotifications}>
            <NotificationsCard />
        </SettingsSection>

        {isAdmin && (
            <SettingsSection
                title="Review reasons"
                description="Ready-made reasons to pick when rejecting. You can still edit the text before sending. Shared by all admins."
            >
                <ReviewReasonsCard />
            </SettingsSection>
        )}

        <SettingsSection title="Feature tour" description="New to Unbox, or want a refresher?">
            <TourCard />
        </SettingsSection>
    </div>
    )
}

export default SettingsPage
