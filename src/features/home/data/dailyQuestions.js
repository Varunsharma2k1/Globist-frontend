/**
 * Question of the day: the bundled set used until the backend serves
 * GET /questions/today (see api/questionOfDay.js). One question per local
 * day, rotating through this list.
 *
 * PLACEHOLDER: `seedVotes` are made-up starting counts so the live
 * percentages read sensibly before real votes exist. Replace with server
 * totals as soon as the endpoint is live.
 */
const img = {
  valleyOfFlowers: require('../../../../assets/home/valley-of-flowers.jpg'),
  manali: require('../../../../assets/spots/manali.jpg'),
  kasol: require('../../../../assets/spots/kasol.jpg'),
  ridges: require('../../../../assets/home/uttarakhand-ridges.jpg'),
  kedarkantha: require('../../../../assets/home/kedarkantha-peak.jpg'),
  spiti: require('../../../../assets/home/spiti-snow.jpg'),
  auli: require('../../../../assets/spots/auli.jpg'),
  kalpa: require('../../../../assets/home/kalpa-kinnaur.jpg'),
  jibhi: require('../../../../assets/spots/jibhi.jpg'),
  bir: require('../../../../assets/spots/bir-billing.jpg'),
  rishikesh: require('../../../../assets/home/rishikesh-ganges.jpg'),
  munsiyari: require('../../../../assets/home/munsiyari-panchachuli.jpg'),
  nainital: require('../../../../assets/spots/nainital.jpg'),
  shimla: require('../../../../assets/spots/shimla.jpg'),
};

const HP = 'himachal-pradesh';
const UK = 'uttarakhand';

export const DAILY_QUESTIONS = [
  {
    id: 'monsoon-trek',
    question: 'Best monsoon trek?',
    options: [
      {
        id: 'vof',
        name: 'Valley of Flowers',
        where: 'Chamoli, UK',
        regionKey: UK,
        image: img.valleyOfFlowers,
        seedVotes: 1118,
      },
      {
        id: 'hampta',
        name: 'Hampta Pass',
        where: 'Manali, HP',
        regionKey: HP,
        image: img.manali,
        seedVotes: 656,
      },
      {
        id: 'kheerganga',
        name: 'Kheerganga',
        where: 'Kasol, HP',
        regionKey: HP,
        image: img.kasol,
        seedVotes: 437,
      },
      {
        id: 'khaliya',
        name: 'Khaliya Top',
        where: 'Munsiyari, UK',
        regionKey: UK,
        image: img.ridges,
        seedVotes: 219,
      },
    ],
  },
  {
    id: 'first-snow',
    question: 'Where would you see your first snow?',
    options: [
      {
        id: 'kedarkantha',
        name: 'Kedarkantha',
        where: 'Uttarkashi, UK',
        regionKey: UK,
        image: img.kedarkantha,
        seedVotes: 902,
      },
      {
        id: 'spiti',
        name: 'Spiti Valley',
        where: 'Lahaul-Spiti, HP',
        regionKey: HP,
        image: img.spiti,
        seedVotes: 841,
      },
      {
        id: 'auli',
        name: 'Auli',
        where: 'Chamoli, UK',
        regionKey: UK,
        image: img.auli,
        seedVotes: 512,
      },
      {
        id: 'kalpa',
        name: 'Kalpa',
        where: 'Kinnaur, HP',
        regionKey: HP,
        image: img.kalpa,
        seedVotes: 298,
      },
    ],
  },
  {
    id: 'slow-week',
    question: 'One slow week off the grid. Where?',
    options: [
      {
        id: 'jibhi',
        name: 'Jibhi',
        where: 'Kullu, HP',
        regionKey: HP,
        image: img.jibhi,
        seedVotes: 764,
      },
      {
        id: 'munsiyari',
        name: 'Munsiyari',
        where: 'Pithoragarh, UK',
        regionKey: UK,
        image: img.munsiyari,
        seedVotes: 611,
      },
      {
        id: 'bir',
        name: 'Bir',
        where: 'Kangra, HP',
        regionKey: HP,
        image: img.bir,
        seedVotes: 583,
      },
      {
        id: 'kalpa',
        name: 'Kalpa',
        where: 'Kinnaur, HP',
        regionKey: HP,
        image: img.kalpa,
        seedVotes: 340,
      },
    ],
  },
  {
    id: 'weekend-from-delhi',
    question: 'Best weekend escape from Delhi?',
    options: [
      {
        id: 'rishikesh',
        name: 'Rishikesh',
        where: 'Dehradun, UK',
        regionKey: UK,
        image: img.rishikesh,
        seedVotes: 1204,
      },
      {
        id: 'nainital',
        name: 'Nainital',
        where: 'Nainital, UK',
        regionKey: UK,
        image: img.nainital,
        seedVotes: 688,
      },
      {
        id: 'kasol',
        name: 'Kasol',
        where: 'Kullu, HP',
        regionKey: HP,
        image: img.kasol,
        seedVotes: 652,
      },
      {
        id: 'shimla',
        name: 'Shimla',
        where: 'Shimla, HP',
        regionKey: HP,
        image: img.shimla,
        seedVotes: 377,
      },
    ],
  },
];
