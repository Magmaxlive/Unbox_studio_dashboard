import type { ReactNode } from "react"
import logo from '../../assets/images/logo.png'

interface AuthCardProps {
    title : string;
    subtitle ? : ReactNode;
    wide ? : boolean;
    children : ReactNode
}

const AuthCard = ({title,subtitle,wide=false,children}:AuthCardProps) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-800 px-4 py-10">
      <div className={`flex w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-ink text-white shadow-2xl ${wide ? 'max-w-lg' : 'max-w-md'}`}>
        <div className="flex items-center justify-center bg-violet px-6 py-5">
            <img src={logo} alt="Unbox logo" className="h-auto w-32 object-contain" />
        </div>

        <div className="px-8 py-6">
            <div className="flex flex-col gap-1 text-center">
                <h1 className="text-xl font-semibold tracking-wider">{title}</h1>
                {subtitle && <p className="text-Smartphone text-neutral-400">{subtitle}</p>}
            </div>

            {children}

            <p className="mt-8 text-center text-xs text-neutral-500">
                Unbox Studio . Content Management
            </p>
        </div>
      </div>
    </div>
  )
}

export default AuthCard
