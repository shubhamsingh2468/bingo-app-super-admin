import { Suspense } from 'react';
import { PlayersPage } from '@/components/pages/PeoplePages';

export default function Page() {
  return <Suspense fallback={<div className="full-screen-loading"><span className="spinner" />Loading player directory…</div>}><PlayersPage /></Suspense>;
}
