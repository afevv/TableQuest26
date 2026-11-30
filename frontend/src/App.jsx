import { useEffect } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router'
import { Show } from '@clerk/react'
import Introduction from './pages/Introduction'
import Home from './pages/Home'
import DepartmentRace from './pages/DepartmentRace'
import SpaceJourney from './pages/SpaceJourney'
import Settings from './pages/Settings'
import AboutUs from './pages/AboutUs'
import AlarmToast from './components/AlarmToast'
import NotificationToast from './components/NotificationToast'
import { EXERCISE_PAGE_DATA } from './data/exercisePage'
import { SOCIAL_PAGE_DATA } from './data/socialPage'
import { useCurrentUser } from './hooks/useCurrentUser'
import { useGameConfig } from './hooks/useGameConfig'
import { useQuestProgress } from './hooks/useQuestProgress'
import { useSavedNumber } from './hooks/useSavedState'
import { startPicoBridge } from './utils/picoBridge'

function App() {
  const { alertIntervalMin } = useGameConfig().settings

  // Registers the signed-in Clerk user in the backend. Its .id is the Clerk id; pass it down when pages need it.
  useCurrentUser()

  // Connects to the Pico over MQTT.
  useEffect(() => startPicoBridge(), [])

  // Minutes between quest alarms, changed in Settings. The Pico quest scheduler should use it too.
  const [questInterval, setQuestInterval] = useSavedNumber(
    'tablequest-quest-interval', alertIntervalMin.default, alertIntervalMin.min, alertIntervalMin.max,
  )

  // Kept here so the alarms ring on every page.
  const exercise = useQuestProgress(EXERCISE_PAGE_DATA, questInterval)
  const social = useQuestProgress(SOCIAL_PAGE_DATA, questInterval)
  const ringing = [exercise, social].filter(({ alarm }) => alarm.isRinging)

  return (
    <>
      <div className="fixed left-1/2 top-4 z-60 -translate-x-1/2 space-y-2">
        {ringing.map((quests) => <AlarmToast key={quests.data.id} quests={quests} />)}
      </div>
      {/* Notifications the Pico sends over MQTT (e.g. water). */}
      <NotificationToast />
      <Routes>
        <Route path="/" element={<Introduction />} />
        <Route element={<Show when="signed-in" fallback={<Navigate to="/" replace />}><Outlet /></Show>}>
          <Route path="/home" element={<Home exercise={exercise} social={social} />} />
          <Route path="/exercise" element={<Navigate to="/home?mode=exercise" replace />} />
          <Route path="/social" element={<Navigate to="/home?mode=social" replace />} />
          <Route path="/department-race" element={<DepartmentRace />} />
          <Route path="/space-journey" element={<SpaceJourney />} />
          <Route path="/progress" element={<Navigate to="/space-journey" replace />} />
          <Route
            path="/settings"
            element={
              <Settings questInterval={questInterval} setQuestInterval={setQuestInterval} />
            }
          />
          <Route path="/reminders" element={<Navigate to="/settings" replace />} />
          <Route path="/about-us" element={<AboutUs />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
