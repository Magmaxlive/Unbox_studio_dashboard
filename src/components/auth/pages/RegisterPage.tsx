import { useState } from "react"
import { Link } from "react-router-dom"
import { useForm } from "@tanstack/react-form"
import { MailCheck } from "lucide-react"
import AuthCard,{authButtonClass,authErrorClass,authFieldClass,authLabelClass,authLinkClass} from "../AuthCard"
import { Input } from "../../ui/Input"
import { zodValidator } from "../../../lib/validators"
import { registerSchema,ABOUT_MAX,type RegisterFormValues } from "../../../schemas/auth/accountSchema"
import { register,resendVerification } from "../../../api/auth"
import { getApiErrorMessage,getFieldErrors } from "../../../utlis/apiErros"

const GUIDELINES_URL = `${import.meta.env.VITE_PUBLIC_SITE_URL ?? ''}/contributor-guidelines`;


const RegisterPage = () => {
    const [fieldErrors,setFieldErrors] = useState<Record<string,string>>({});
    const [formError,setFormError] = useState('');
    const [submittedEmail,setSubmittedEmail] = useState('');
    const [honeypot,setHoneypot] = useState('');
    const [resendState,setResendState] = useState<'idle'|'sending'|'sent'>('idle');

    const form = useForm({
        defaultValues : {
            name : '',
            email : '',
            password : '',
            confirm_password : '',
            about : '',
            agree_to_guidelines : false,
        } as RegisterFormValues,

        onSubmit : async ({value}) => {
            setFieldErrors({});
            setFormError('');

            const result = registerSchema.safeParse(value);
            if (!result.success) return ;

            const local : Record<string,string> = {};
            if (value.password !== value.confirm_password) local.confirm_password = "The passwords don't match.";
            if (!value.agree_to_guidelines) local.agree_to_guidelines = 'Please agree to the contributor guidelines to continue.';
            if (Object.keys(local).length){
                setFieldErrors(local);
                return;
            }

            try {
                await register({
                    name : value.name.trim(),
                    email : value.email.trim(),
                    password : value.password,
                    about : value.about.trim(),
                    agree_to_guidelines : value.agree_to_guidelines,
                    website : honeypot
                });
                setSubmittedEmail(value.email.trim());
            } catch (error) {
                const fields = getFieldErrors(error);
                if (Object.keys(fields).length) setFieldErrors(fields);
                else setFormError(getApiErrorMessage(error));
            }
        },
    });

    const handleResend = async () => {
        setResendState('sending');
        try{
            await resendVerification(submittedEmail);
        } finally{
            setResendState('sent');
        }
    }

    // after signing up

    if (submittedEmail){
        return (
            <AuthCard title="Check your email" subtitle='One more step to apply'>
                <div className="my-6 flex flex-col items-center gap-4 text-center">
                    <MailCheck size={40} className="text-violet-300" />
                    <p className="text-sm leading-6 text-neutral-300">
                       We've sent a confirmation link to <span className="font-semibold text-white">{submittedEmail}</span>.
                       Open it to confirm your email; then our team will review your application. 
                    </p>

                    <p className="text-xs text-neutral-500">The link expires in 3 days. Check your spam folder if you can't see it.</p>

                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={resendState !== 'idle'}
                        className="cursor-pointer text-sm font-medium text-white underline underline-offset-2 disabled:cursor-default disabled:no-underline disabled:text-neutral-400"
                        >

                        {resendState === 'sent' ? 'A new link is on its way.' : resendState === 'sending' ? 'Sending..' : 'Send the link again'}
                    </button>
                </div>
                <p className="text-center text-sm text-neutral-400">
                    <Link to='/login' className={authLinkClass} >Back to log in</Link>
                </p>
            </AuthCard>
        )
    }

    // the form
  return (
    <AuthCard wide title="Become a contributor" subtitle="Share your stories from New Zealand on Unbox."  >
        <form
            className="my-6 space-y-5"
            noValidate
            onSubmit={(e)=>{e.preventDefault(); e.stopPropagation(); void form.handleSubmit(); }}
            >

                <form.Field name="name" validators={{ onBlur : zodValidator(registerSchema.shape.name) }}>
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>Your name</label>
                            <Input field={field} placeholder="e.g. Aroha smith" autoComplete="name"  />
                            {fieldErrors.name && <p className={authErrorClass}>{fieldErrors.name}</p> } 
                        </div>
                    )}
                </form.Field>

                <form.Field name="email" validators={{ onBlur : zodValidator(registerSchema.shape.email) }}>
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>Email address</label>
                            <Input field={field} placeholder="your@example.com" autoComplete="email"  />
                            {fieldErrors.email && <p className={authErrorClass}>{fieldErrors.email}</p> } 
                        </div>
                    )}
                </form.Field>

                <form.Field name="password" validators={{ onBlur : zodValidator(registerSchema.shape.password) }}>
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>Password</label>
                            <Input field={field} type="password" placeholder="At least 8 characters" autoComplete="new-password"  />
                            {fieldErrors.password && <p className={authErrorClass}>{fieldErrors.password}</p> } 
                        </div>
                    )}
                </form.Field>

                <form.Field name="confirm_password">
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>Confirm Password</label>
                            <Input field={field} type="password" placeholder="Type it again" autoComplete="new-password"  />
                            {fieldErrors.confirm_password && <p className={authErrorClass}>{fieldErrors.confirm_password}</p> } 
                        </div>
                    )}
                </form.Field>

                <form.Field name="about">
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>
                                About you <span className="font-normal text-neutral-500">(optional)</span>
                            </label>
                            <textarea 
                                id={field.name}
                                rows={4}
                                value={field.state.value}
                                onChange={(e)=>field.handleChange(e.target.value)}
                                onBlur={field.handleBlur}
                                maxLength={ABOUT_MAX}
                                placeholder="What would you like to share? Links to your work help us review your application."
                                className={authFieldClass}
                             />
                            <p className="mt-1 text-right text-xs text-neutral-500">{field.state.value.length}/{ABOUT_MAX}</p>
                            {fieldErrors.about && <p className={authErrorClass}>{fieldErrors.about}</p> } 
                        </div>
                    )}
                </form.Field>

                <form.Field name="agree_to_guidelines">
                    {(field)=>(
                        <div>
                            <label className="flex cursor-pointer items-start gap-3 text-sm text-neutral-300">
                                <input
                                    type="checkbox"
                                    checked={field.state.value}
                                    onChange={(e)=>field.handleChange(e.target.checked)}
                                    className="mt-0.5 size-4 shrink-0 accent-violet"
                                />
                                <span>
                                    I agree to the{' '}
                                    <a href={GUIDELINES_URL} target="_blank" rel="noopener noreferrer" className={authLinkClass}>
                                        contributor guidelines
                                    </a>
                                    , and confirm I own, or have permission to share, everything I upload.
                                </span>
                            </label>
                            {fieldErrors.agree_to_guidelines && <p className={authErrorClass}>{fieldErrors.agree_to_guidelines}</p>}
                        </div>
                    )}
                </form.Field>

                {/* honeypot : off-screen and skipped by keyboard and screen readers; bots fill it in*/}
                <div className="absoulte -left-[9999px] h-px w-px overflow-hidden">
                    <label htmlFor="website">Website</label>
                    <input 
                        type="text"
                        name="website"
                        id="website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e)=> setHoneypot(e.target.value)} />
                </div>

                {formError && <p className="text-center text-sm text-red-400" role="alert">{formError}</p> } 

                <form.Subscribe selector={(state)=>state.isSubmitting} >
                    {(isSubmitting)=>(
                        <button type="submit" disabled={isSubmitting} className={authButtonClass} >
                            {isSubmitting ? 'Sending...' : 'Apply to contribute'}
                        </button>
                    )}
                </form.Subscribe>
        </form>

        <p className="text-center text-sm text-neutral-400">
            Already a contributor ? <Link to='/login' className={authLinkClass} >Log in</Link>
        </p>
      
    </AuthCard>
  )
}

export default RegisterPage
