import { Sidebar } from '@/components/layout/Sidebar'
import { PageTransition } from '@/components/layout/PageTransition'
import { AuthProvider } from '@/contexts/AuthContext'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-background flex">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 lg:ml-[240px]">
          <main className="flex-1 overflow-auto">
            <PageTransition>
              <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
                {children}
              </div>
            </PageTransition>
          </main>
        </div>
      </div>
    </AuthProvider>
  )
}
