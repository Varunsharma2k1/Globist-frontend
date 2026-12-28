import React from 'react';
import { Rocket, Clapperboard, CalendarDays, MapPin, Users } from 'lucide-react-native';
import HubSection from './HubSection';
import DontMissGrid from './DontMissGrid';
import TrendingSpots from './TrendingSpots';
import TapesRail from './TapesRail';
import PackageRow from './PackageRow';
import HubCommunities from './HubCommunities';
import HubNotice from './HubNotice';
import SoonCard from './SoonCard';
import HubStays from '../../stays/components/HubStays';
import { isLiveHub } from '../utils/hubStyle';

/**
 * The hub's sections in reading order. Every region shows every section; one
 * with nothing yet says "Coming soon" (SoonCard), so travellers see what's on the way.
 *
 * Every state: don't miss, trending spots, hostels & stays
 * (when any are listed), tapes, communities.
 * Trending packages: live where trips are on sale, "coming soon" elsewhere. Don't miss comes
 * from the seasonal guide until live news for the state is in.
 */
export default function HubBody({ hub, actions, onOpenItem }) {
  const name = hub.region.name;
  const { dontMiss, dontMissTotal, trendingSpots, tapes, communities } = hub;
  const live = isLiveHub(hub);

  const communitiesSection = (
    <HubSection title="Communities" subtitle={`People who travel ${name}`}>
      {communities.length ? (
        <HubCommunities items={communities} onOpen={actions.openCommunity} />
      ) : (
        <SoonCard
          icon={Users}
          text={`Groups of people who travel ${name} will be live here soon.`}
        />
      )}
    </HubSection>
  );

  return (
    <>
      <HubSection
        title="Don’t miss this"
        subtitle="Festivals, parties and events coming up"
        onAction={
          dontMissTotal > dontMiss.length
            ? () => actions.openSection('dontMiss', 'Don’t miss this')
            : null
        }
      >
        {dontMiss.length ? (
          <DontMissGrid items={dontMiss} onOpen={onOpenItem} regionKey={hub.region.key} />
        ) : (
          <SoonCard
            icon={CalendarDays}
            text={`Festivals, parties and events in ${name} will be live here soon.`}
          />
        )}
      </HubSection>

      <HubSection
        title="Trending spots"
        subtitle={
          live ? 'Ranked by what travellers are posting' : 'Where travellers are heading now'
        }
        bleed
        onAction={
          trendingSpots.length ? () => actions.openSection('spots', 'Trending spots') : null
        }
      >
        {trendingSpots.length ? (
          <TrendingSpots spots={trendingSpots} onOpen={(s) => actions.openSpot(s.key)} />
        ) : (
          <SoonCard
            inset
            icon={MapPin}
            text={`The places travellers love in ${name} will be live here soon.`}
          />
        )}
      </HubSection>

      <HubStays regionKey={hub.region.key} regionName={name} />

      <HubSection
        title={`Tapes from ${name}`}
        bleed
        onAction={tapes.length ? () => actions.openSection('tapes', `Tapes from ${name}`) : null}
      >
        {tapes.length ? (
          <TapesRail tapes={tapes} onOpen={(i) => actions.openTapes(tapes, i)} />
        ) : (
          <SoonCard
            inset
            icon={Clapperboard}
            text={`Travellers' tapes from ${name} will show here soon. Been there? Post the first one.`}
            cta="Share a tape"
            onPress={actions.postTape}
          />
        )}
      </HubSection>

      {tapes.length && tapes.length < 4 ? (
        <HubNotice
          icon={Clapperboard}
          title={`Been to ${name}?`}
          body={`Post a tape and tag the place. It shows up here for everyone planning ${name}.`}
          cta="Share a tape"
          onPress={actions.postTape}
        />
      ) : null}

      {live ? (
        <LiveTrips hub={hub} actions={actions} communities={communitiesSection} />
      ) : (
        <>
          <HubSection title="Trending packages">
            <SoonCard icon={Rocket} text={`Trip packages in ${name} will be live here soon.`} />
          </HubSection>
          {communitiesSection}
        </>
      )}
    </>
  );
}

/** Live regions: packages, then communities. */
function LiveTrips({ hub, actions, communities }) {
  const { packages, packageCount } = hub;
  const more = packageCount > packages.length;
  return (
    <>
      <HubSection
        title="Trending packages"
        onAction={more ? () => actions.openSection('packages', 'Trending packages') : null}
        action={more ? `All ${packageCount}` : undefined}
      >
        {packages.length ? (
          packages.map((t) => <PackageRow key={t._id} trip={t} onPress={actions.openTrip} />)
        ) : (
          <SoonCard
            icon={Rocket}
            text={`Trip packages in ${hub.region.name} will be live here soon.`}
          />
        )}
      </HubSection>

      {communities}
    </>
  );
}
