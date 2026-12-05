import React from 'react';
import { Rocket, Clapperboard } from 'lucide-react-native';
import HubSection from './HubSection';
import HappeningList from './HappeningList';
import DontMissGrid from './DontMissGrid';
import TrendingSpots from './TrendingSpots';
import TapesRail from './TapesRail';
import PackageRow from './PackageRow';
import HubCommunities from './HubCommunities';
import OperatorsList from './OperatorsList';
import HubNotice from './HubNotice';
import { isLiveHub } from '../utils/hubStyle';

/**
 * The hub's sections in reading order. Empty sections are left out entirely
 * (no empty headers), so a young region still looks finished.
 *
 * Every state: happening now, don't miss, trending spots, tapes, communities.
 * Live regions add trending packages and verified operators; elsewhere a
 * "stay tuned" card closes the page instead. Happening / don't miss come
 * from the seasonal guide until live news for the state is in.
 */
export default function HubBody({ hub, actions, onOpenItem }) {
  const name = hub.region.name;
  const { happening, dontMiss, dontMissTotal, trendingSpots, tapes, communities } = hub;
  const live = isLiveHub(hub);
  // Sourced news items carry a link; otherwise it's the seasonal guide.
  const fromNews = happening.some((i) => i.source);

  const communitiesSection = communities.length ? (
    <HubSection title="Communities" subtitle={`People who travel ${name}`}>
      <HubCommunities items={communities} onOpen={actions.openCommunity} />
    </HubSection>
  ) : null;

  return (
    <>
      {happening.length ? (
        <HubSection
          title="Happening now"
          subtitle={
            fromNews
              ? 'Live from the news · weather, roads, events'
              : 'This season · weather, roads, events'
          }
        >
          <HappeningList items={happening} onOpen={onOpenItem} regionKey={hub.region.key} />
        </HubSection>
      ) : null}

      {dontMiss.length ? (
        <HubSection
          title="Don’t miss this"
          subtitle="Festivals, parties and events coming up"
          onAction={
            dontMissTotal > dontMiss.length
              ? () => actions.openSection('dontMiss', 'Don’t miss this')
              : null
          }
        >
          <DontMissGrid items={dontMiss} onOpen={onOpenItem} regionKey={hub.region.key} />
        </HubSection>
      ) : null}

      {trendingSpots.length ? (
        <HubSection
          title="Trending spots"
          subtitle={
            live ? 'Ranked by what travellers are posting' : 'Where travellers are heading now'
          }
          bleed
          onAction={() => actions.openSection('spots', 'Trending spots')}
        >
          <TrendingSpots spots={trendingSpots} onOpen={(s) => actions.openSpot(s.key)} />
        </HubSection>
      ) : null}

      {tapes.length ? (
        <HubSection
          title={`Tapes from ${name}`}
          bleed
          onAction={() => actions.openSection('tapes', `Tapes from ${name}`)}
        >
          <TapesRail tapes={tapes} onOpen={(i) => actions.openTapes(tapes, i)} />
        </HubSection>
      ) : null}

      {tapes.length < 4 ? (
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
          {communitiesSection}
          <HubNotice
            icon={Rocket}
            title="Stay tuned, we’re launching here soon"
            body={`Trip packages and verified operators in ${name} are on the way. Until then, the news, events, spots and travellers’ tapes above are live.`}
          />
        </>
      )}
    </>
  );
}

/** Live regions: packages, then communities, then verified operators (last). */
function LiveTrips({ hub, actions, communities }) {
  const { packages, packageCount, agencies, agencyCount } = hub;
  const more = packageCount > packages.length;
  return (
    <>
      {packages.length ? (
        <HubSection
          title="Trending packages"
          onAction={more ? () => actions.openSection('packages', 'Trending packages') : null}
          action={more ? `All ${packageCount}` : undefined}
        >
          {packages.map((t) => (
            <PackageRow key={t._id} trip={t} onPress={actions.openTrip} />
          ))}
        </HubSection>
      ) : null}

      {communities}

      {agencies.length ? (
        <HubSection title="Verified operators">
          <OperatorsList
            agencies={agencies}
            total={agencyCount}
            onOpen={actions.openAgency}
            onAll={actions.openAllOperators}
          />
        </HubSection>
      ) : null}
    </>
  );
}
