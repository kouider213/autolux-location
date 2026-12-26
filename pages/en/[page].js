// Pages de location écrites en anglais et servies en anglais. Mêmes réglages (prix, durée, âge, passeport) que partout.
import SeoLanding from '../../components/SeoLanding';
import dict from '../../lib/dict-en';
import { addDict, useLang } from '../../lib/i18n';
import { condOf } from '../../lib/rules';
import { seoCarsProps } from '../../lib/seoCars';

addDict('en', dict);
const days = (n) => `${n} day${n > 1 ? 's' : ''}`;

const PAGES = {
  'car-rental-oran': ({ from, to, min }) => ({
    metaTitle: `Car rental in Oran, no deposit${from ? ` — from ${from}/day` : ''} | Fik`,
    metaDesc: `Rent a car in Oran, Algeria with no deposit${from ? `, from ${from} per day` : ''}: small cars, SUVs and 9-seaters. Unlimited mileage, airport handover, replies 7 days a week.`,
    breadcrumbName: 'Car rental Oran',
    h1a: 'Car rental in Oran', h1b: 'with no deposit',
    intro: 'Pick the car you need in Oran: a small economical car, an SUV or a 9-seater for the whole family. No deposit, unlimited mileage, handover at the airport or at our Hay Badr agency.',
    bullets: ['No deposit: no money blocked during the rental', 'Unlimited mileage anywhere in Algeria', 'Pick-up and return at Oran airport or at our Hay Badr agency', 'Small cars, SUVs and 9-seaters', 'Price per day shown on every car page', 'Book online or on WhatsApp, 7 days a week'],
    why: [
      { h: 'Why rent from Fik Conciergerie', p: 'No blocked deposit and no surprise on the price. You get a car that is ready, a clear contract, and someone to talk to on WhatsApp for the whole rental.' },
      { h: 'Coming from abroad?', p: 'Book before you fly and we hand you the car at Oran airport when you land.' },
    ],
    carsTitle: 'Cars to rent in Oran',
    guide: [
      { h: 'How to rent a car in Oran', list: ['Choose your car: the price per day is on its page.', 'Send your request online or on WhatsApp with your dates, and your flight number if you are flying in.', 'We check the car for your dates and come back to you with a confirmation and a tracking number.', 'Collect the car at our Hay Badr agency or at Oran Es-Senia airport.'] },
      { h: 'How much does it cost?', p: from ? `Prices range from ${from} to ${to} per day depending on the car, with unlimited mileage and no deposit. For a long rental, ask us for a weekly or monthly price.` : 'The price depends on the car and the length of the rental. It is shown on every car page, with unlimited mileage and no deposit.' },
      { h: 'Which car should you choose?', p: 'In town, a small car is easy to park and cheap to run. For a family or a trip to Tlemcen, Mostaganem or the coast, an SUV is more comfortable. For a large group, a 9-seater takes everyone.' },
    ],
    faq: [
      { q: 'Do I have to pay a deposit?', a: 'No. There is no deposit.' },
      { q: 'Which documents do I need?', a: 'A valid passport and a valid driving licence. Your passport is kept during the rental and given back when you return the car.' },
      { q: 'What is the minimum age?', a: 'You must be at least 35 years old. This is required by our insurance.' },
      { q: 'What is the minimum rental period?', a: `${days(min)}. One rental day is 24 hours from the time you collect the car.` },
      { q: 'Is the mileage limited?', a: 'Unlimited mileage anywhere in Algeria.' },
      { q: 'Can I collect the car at the airport?', a: 'Yes, pick-up and return are possible at Oran Es-Senia airport or at our Hay Badr agency.' },
      { q: 'Can I have a baby seat?', a: "Yes, it is free on request. Tell us the child's age." },
    ],
    related: [{ href: '/en/car-rental-oran-airport', label: 'Car rental at Oran airport' }, { href: '/cars', label: 'All cars and prices' }, { href: '/conditions', label: 'Rental conditions' }, { href: '/reviews', label: 'Customer reviews' }],
    wa: 'Hello, I would like to rent a car in Oran. Can you help me?',
  }),
  'car-rental-oran-airport': ({ from, min }) => ({
    metaTitle: 'Car rental at Oran airport (ORN), no deposit | Fik',
    metaDesc: `Rent a car at Oran Es-Senia airport: it is waiting when you land${from ? `, from ${from} per day` : ''}. No deposit, unlimited mileage, book before you fly.`,
    breadcrumbName: 'Car rental at Oran airport',
    h1a: 'Car rental at Oran airport', h1b: 'waiting when you land',
    intro: 'Land at Oran Es-Senia and your car is there. Book before you fly and send us your flight number: we time the handover to your arrival. No deposit, unlimited mileage.',
    bullets: ['Handover at Oran Es-Senia airport (ORN)', 'No deposit: no money blocked', 'Unlimited mileage anywhere in Algeria', 'Handover timed to your flight', 'Return at the airport before your flight home', 'Replies on WhatsApp, 7 days a week'],
    why: [
      { h: 'Straight from the terminal to the road', p: 'We go through the documents, walk around the car together and you leave for your family or your hotel. No taxi to look for.' },
      { h: 'What if my flight is late?', p: 'Give us your flight number when you book and we move the handover to the new arrival time.' },
    ],
    carsTitle: 'Cars delivered at Oran airport',
    guide: [
      { h: 'Step by step', list: ['Choose your car and send your request before you fly.', 'Give us your flight number and arrival time in Oran.', 'We check the car for your dates and confirm on WhatsApp.', 'When you come out, we check the car together and you get the keys.', 'At the end of your stay, return it at the airport or at our Hay Badr agency.'] },
      { h: 'Which car for an airport pick-up?', p: 'Think about luggage first. For two people a small car is enough. For a family with large suitcases, take an SUV. For more than five people, take the 9-seater.' },
    ],
    faq: [
      { q: 'Do you really hand over the car at the airport?', a: 'Yes, at Oran Es-Senia airport, timed to your arrival.' },
      { q: 'Can I return the car at the airport?', a: 'Yes, at the airport or at our Hay Badr agency.' },
      { q: 'Do I have to pay a deposit?', a: 'No. There is no deposit.' },
      { q: 'Which documents do I need?', a: 'A valid passport and a valid driving licence. Your passport is kept during the rental and given back when you return the car.' },
      { q: 'What are the minimum age and rental period?', a: `You must be at least 35 years old, and the minimum rental is ${days(min)}.` },
    ],
    related: [{ href: '/en/car-rental-oran', label: 'Car rental in Oran' }, { href: '/cars', label: 'All cars and prices' }, { href: '/conditions', label: 'Rental conditions' }, { href: '/contact', label: 'Contact us' }],
    wa: 'Hello, I would like to rent a car and collect it at Oran airport. Can you help me?',
  }),
};

export default function PageEn({ slug, cars = [], fromPrice = '', toPrice = '' }) {
  const { rules } = useLang(), { wa, ...p } = PAGES[slug]({ from: fromPrice, to: toPrice, min: condOf(rules).min_days });
  return <SeoLanding pageLang="en" slug={`en/${slug}`} {...p} cars={cars}
    ctaTitle="Ready to book?" ctaText="Quick replies on WhatsApp, 7 days a week. No deposit, and we go through the paperwork with you."
    ctaPrimary={{ href: '/reservation', label: 'Book now' }} ctaSecondary={{ wa }} />;
}

export const getStaticPaths = () => ({ paths: Object.keys(PAGES).map((page) => ({ params: { page } })), fallback: false });
export async function getStaticProps({ params }) {
  return { props: { ...(await seoCarsProps(12)), slug: params.page, pageLang: 'en' }, revalidate: 300 };
}
