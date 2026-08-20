import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { PageTransition } from '@/components/layout/PageTransition'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[240px]">
        <Header />
        <main className="flex-1 pt-[56px] overflow-auto">
          <PageTransition>
            <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
              {children}
            </div>
          </PageTransition>
        </main>
      </div>
    </div>
  )
}
