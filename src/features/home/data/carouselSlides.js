/**
 * Slides for the Home carousel: offbeat places in Himachal Pradesh and
 * Uttarakhand (name + location + photo only), then the "Explore Destinations
 * via Reels" slide last. `target` is the screen the slide opens when tapped;
 * place slides open their state's Region Hub (`params`).
 * Photos are bundled in assets/home (credits in CREDITS.md there).
 */
export const CAROUSEL_SLIDES = [
  {
    id: 'kalpa',
    glow: '#4A6E92', // ambient tint behind Home's header (from the photo)
    title: 'Kalpa',
    location: 'Kinnaur, Himachal Pradesh',
    image: require('../../../../assets/home/kalpa-kinnaur.jpg'),
    target: 'RegionHub',
    params: { regionKey: 'himachal-pradesh', name: 'Himachal Pradesh' },
  },
  {
    id: 'kedarkantha',
    glow: '#4F63A8', // ambient tint behind Home's header (from the photo)
    title: 'Kedarkantha',
    location: 'Uttarkashi, Uttarakhand',
    image: require('../../../../assets/home/kedarkantha-peak.jpg'),
    target: 'RegionHub',
    params: { regionKey: 'uttarakhand', name: 'Uttarakhand' },
  },
  {
    id: 'munsiyari',
    glow: '#3F7BC0', // ambient tint behind Home's header (from the photo)
    title: 'Munsiyari',
    location: 'Pithoragarh, Uttarakhand',
    image: require('../../../../assets/home/munsiyari-panchachuli.jpg'),
    target: 'RegionHub',
    params: { regionKey: 'uttarakhand', name: 'Uttarakhand' },
  },
  {
    id: 'valley-of-flowers',
    glow: '#4E7A2E', // ambient tint behind Home's header (from the photo)
    title: 'Valley of Flowers',
    location: 'Chamoli, Uttarakhand',
    image: require('../../../../assets/home/valley-of-flowers.jpg'),
    target: 'RegionHub',
    params: { regionKey: 'uttarakhand', name: 'Uttarakhand' },
  },
  {
    id: 'reels',
    glow: '#A0743E', // ambient tint behind Home's header (from the photo)
    title: 'Explore Destinations via Tapes',
    cta: 'Watch Tapes Now →',
    image: require('../../../../assets/home/rishikesh-ganges.jpg'),
    target: 'ReelsTab',
  },
];
