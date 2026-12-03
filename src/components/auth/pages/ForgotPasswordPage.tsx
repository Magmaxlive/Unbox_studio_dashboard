import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from '@tanstack/react-form'
import { MailCheck } from 'lucide-react'
import AuthCard, { authButtonClass, authLabelClass, authLinkClass } from '../AuthCard'
import { Input } from '../../ui/Input'
import { zodValidator } from '../../../lib/validators'
import { emailSchema } from '../../../schemas/auth/accountSchema'
import { requestPasswordReset } from '../../../api/auth'
import { getApiErrorMessage } from '../../../utlis/apiErros'


const ForgotPasswordPage = () => {
    const [sentTo,setSentTo] = useState('');
    const [formError,setFormError] = useState('')

    const form = useForm({
        defaultValues : {email : ''},
        onSubmit : async ({value}) => {
            setFormError('');
            if (!emailSchema.safeParse(value).success) return ;
            try {
                await requestPasswordReset(value.email.trim());
                setSentTo(value.email.trim());
            } catch (error) {
                setFormError(getApiErrorMessage(error))
            }
        },
    });

    if (sentTo) {
        return (
            <AuthCard title='Check your email' >
                <div className="my-6 flex flex-col items-center gap-4 text-center">
                    <MailCheck size={40} className='text-violet-300' />
                    <p className="text-sm leading-6 text-neutral-300">
                        If an account exists for <span className="font-semibold text-white">{sentTo}</span>, we've sent a link to reset its password. 
                    </p>
                    <p className="text-xs text-neutral-500">The link expires in 3 days and work once.</p>
                </div>
                 <p className="text-center text-sm"><Link to="/login" className={authLinkClass}>Back to log in</Link></p>
            </AuthCard>
        )
    }


  return (
    <AuthCard title='Forgot your password ?' subtitle="Enter your email and we'll send you a link to reset it.">
        <form
            className='my-6 space-y-5'
            noValidate
            onSubmit={(e)=>{e.preventDefault(); e.stopPropagation(); void form.handleSubmit(); }}>

            <form.Field name='email' validators={{ onBlur : zodValidator(emailSchema.shape.email)}}>
                {(field)=>(
                    <div>
                        <label htmlFor={field.name} className={authLabelClass}>Email address</label>
                        <Input field={field} type='email' placeholder='your@example.com' autoComplete='email' />
                    </div>
                )}
            </form.Field>

             {formError && <p className="text-center text-sm text-red-400" role="alert">{formError}</p>}

             <form.Subscribe selector={(state)=>state.isSubmitting}>
                {(isSubmitting)=>(
                    <button type="submit" disabled={isSubmitting} className={authButtonClass}>
                        {isSubmitting ? 'Sending' : 'Send reset link'}
                    </button>
                )}
             </form.Subscribe>
        </form>
      
      <p className="text-center text-sm text-neutral-400">
                Remembered it? <Link to="/login" className={authLinkClass}>Log in</Link>
        </p>

    </AuthCard>
  )
}

export default ForgotPasswordPage
