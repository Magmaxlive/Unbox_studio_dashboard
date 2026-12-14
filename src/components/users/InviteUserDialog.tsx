import React, { useState } from "react"
import { toast } from "sonner"
import Modal from "../ui/Modal"
import { useInviteUser } from "../../hooks/queries/users"
import { getApiErrorMessage,getFieldErrors } from "../../utlis/apiErros"
import type { UserRole } from "../../types/Users"
import { getRoleLabel } from "./userRole"

interface InviteUserDialogProps {
    isOpen : boolean;
    onclose : () => void;
}

const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
const errorClass = "mt-1.5 text-xs text-red-600"

const InviteUserDialog = ({ isOpen,onclose }:InviteUserDialogProps) => {
    const mutation = useInviteUser();
    const [name,setName] = useState('');
    const [email,setEmail] = useState('');
    const [role,setRole] = useState<UserRole>('contributor');
    const [errors,setErrors] = useState<Record<string,string>>({});

    // start empty each time it opens (adjusted during render, not in an effect)
    const [wasOpen,setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) { setName(''); setEmail(''); setErrors({}); }
    }

    const handleClose = () => { if (!mutation.isPending) onclose(); }

    const handleSubmit = (event:React.FormEvent) => {
        event.preventDefault();
        
        const local : Record<string,string> = {};
        if (!name.trim()) local.name = 'Please enter a name.';
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) local.email = 'Please enter a valid email address.';
        if (Object.keys(local).length) {setErrors(local); return;}

        mutation.mutate({ name : name.trim(), email : email.trim(),role }, {
            onSuccess : (user) => {
                toast.success(`Invitation sent to ${user.name}`);
                onclose();
            },
            onError : (error)=>{
                const fields = getFieldErrors(error);
                if (Object.keys(fields).length) setErrors(fields);
                else setErrors({ form : getApiErrorMessage(error) });
            },
        });
    }

  return (
    <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Invite someone"
        description="They'll get an email with a link to set their password. Their account is approved straight away."
    >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
                <label htmlFor="invite-name" className="mb-1.5 block text-sm font-medium text-gray-700">Name</label>
                <input id='invite-name' type="text" value={name} onChange={(e)=>setName(e.target.value)} maxLength={150} className={inputClass} />
                {errors.name && <p className={errorClass}>{errors.name}</p>}
            </div>

            <div>
                <label htmlFor="invite-email" className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
                <input id='invite-email' type="email" value={email} onChange={(e)=>setEmail(e.target.value)} className={inputClass} />
                {errors.email && <p className={errorClass}>{errors.email}</p>}
            </div>

                        <div>
                <span className="mb-1.5 block text-sm font-medium text-gray-700">Role</span>
                <div className="grid grid-cols-2 gap-2">
                    {(['contributor', 'admin'] as UserRole[]).map((option)=>(
                        <label key={option} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${role === option ? 'border-gray-900 bg-gray-50' : 'border-gray-200'}`}>
                            <input type="radio" name="invite-role" checked={role === option} onChange={()=>setRole(option)} className="mt-0.5 accent-gray-900" />
                            <span>
                                <span className="block font-medium text-gray-900">{getRoleLabel(option)}</span>
                                <span className="block text-xs text-gray-500">
                                    {option === 'admin' ? 'Reviews and manages all content' : 'Submits blogs and videos'}
                                </span>
                            </span>
                        </label>
                    ))}
                </div>
            </div>

            {errors.form && <p className="text-sm text-red-500" role="alert">{errors.form}</p>}

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button 
                    type="button"
                    onClick={handleClose}
                    disabled={mutation.isPending}
                    className="cursor-pointer rounded-lg bg-gray-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-600 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button 
                    type="submit"
                    disabled={mutation.isPending}
                    className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {mutation.isPending ? 'Sending' : 'Send invitation'}
                </button>
            </div>
        </form>
      
    </Modal>
  )
}

export default InviteUserDialog
