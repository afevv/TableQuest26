import { useEffect } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router'
import { Show } from '@clerk/react'
import Introduction from './pages/Introduction'
import Home from './pages/Home'
import DepartmentRace from './pages/DepartmentRace'
import SpaceJourney from './pages/SpaceJourney'
import Settings from './pages/Settings'
import AdminPage from './pages/AdminPage'
import Help from './pages/Help'
import AlarmToast from './components/AlarmToast'
import { useBackend } from '../../controller/backend/useBackend'
import { updatePico } from '../../controller/pico/picoBridge'
import { useQuestProgress } from '../../controller/quests/useQuestProgress'

function Loading() {
  return <p className="min-h-screen bg-[#171717] p-6 text-white">Loading…</p>
}

function App() {
  const backend = useBackend()
  const settings = backend.user?.settings
  const reminders = backend.user?.reminders

  useEffect(() => {
    if (settings) updatePico(settings, reminders)
  }, [settings, reminders])

  // Kept here so the alarms ring on every page.
  const exercise = useQuestProgress(backend, 'exercise')
  const social = useQuestProgress(backend, 'social')
  const ringing = [exercise, social].filter(({ alarm }) => alarm.isRinging)

  return (
    <>
      <div className="fixed left-1/2 top-4 z-60 -translate-x-1/2 space-y-2">
        {ringing.map((quests) => (
          <AlarmToast key={quests.data.id} quests={quests} seconds={backend.config.alarm.messageSeconds} />
        ))}
      </div>
      <Routes>
        <Route path="/" element={<Introduction />} />
        <Route
          element={
            <Show when="signed-in" fallback={<Navigate to="/" replace />}>
              {backend.isLoading ? <Loading /> : <Outlet />}
            </Show>
          }
        >
          <Route path="/home" element={<Home exercise={exercise} social={social} backend={backend} />} />
          <Route path="/exercise" element={<Navigate to="/home?mode=exercise" replace />} />
          <Route path="/social" element={<Navigate to="/home?mode=social" replace />} />
          <Route path="/department-race" element={<DepartmentRace backend={backend} />} />
          <Route path="/space-journey" element={<SpaceJourney backend={backend} />} />
          <Route path="/progress" element={<Navigate to="/space-journey" replace />} />
          <Route path="/settings" element={<Settings backend={backend} />} />
          <Route path="/reminders" element={<Navigate to="/settings" replace />} />
          <Route path="/help" element={<Help backend={backend} />} />
          <Route path="/info" element={<Navigate to="/help" replace />} />
          <Route path="/about-us" element={<Navigate to="/help" replace />} />
          <Route path="/admin-page" element={<AdminPage backend={backend} />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
