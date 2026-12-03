import { useAuth } from '../../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import {LogOut} from 'lucide-react'

interface LogoutProps {
  action : ()=>void;
}

const LogoutButton = ({action}:LogoutProps) => {
    
  return (
    <button type='button' onClick={action} className='cursor-pointer font-semibold capitalize w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition hover:bg-white hover:text-red-600'>
      <LogOut size={20} />
      <span>Logout</span>
    </button>
  )
}

export default LogoutButton
