import { useState } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import { Outlet } from 'react-router-dom'
import { TourProvider } from '../../contexts/TourContext'

const DashboardLayout = () => {
    const [sidebarOpen,setSidebarOpen] = useState(false)
  return (
    // the mobile drawer would cover the parts the tour points at
    <TourProvider onStart={()=>setSidebarOpen(false)}>
    <div className='flex min-h-screen bg-[#F7F7FA]'>
        <Sidebar isOpen={sidebarOpen} onClose={()=>setSidebarOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
            <Header onMenuClick = {()=>setSidebarOpen(true)} />

            <main className="min-w-0 flex-1 p-8 bg-[#F3F4F6] p-4 sm:p-6 lg:p-8">
                <Outlet/>
            </main>
        </div>
      
    </div>
    </TourProvider>
  )
}

export default DashboardLayout
