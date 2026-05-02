import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ParticipantsPage } from './pages/ParticipantsPage'
import { ParticipantDetailPage } from './pages/ParticipantDetailPage'
import { RecordVisitPage } from './pages/RecordVisitPage'
import { VisitDetailPage } from './pages/VisitDetailPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ParticipantsPage />} />
        <Route path="/participants/:ehrId" element={<ParticipantDetailPage />} />
        <Route path="/participants/:ehrId/record" element={<RecordVisitPage />} />
        <Route path="/participants/:ehrId/visit/:versionUid" element={<VisitDetailPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
