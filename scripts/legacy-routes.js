'use strict';

// Lost URLs from the pre-July slug scheme, and the rule for each one.
// Category x state pages are restored when the state still has 3 or more
// matching listings; otherwise they redirect to the live category hub.
// City "orchards near" pages use the same threshold on orchards and farms
// in that city. Renamed category slugs always redirect to the current URL.

const MIN_MATCHES = 3;

const PICKING_TIP =
  'Call or check the farm website before you go. Picking hours change with the weather, and weekday mornings are usually quieter than weekends.';
const ORCHARD_TIP =
  'Call ahead in season. Hours change with the crop, and weekday visits are usually quieter than fall weekends.';
const FARM_TIP =
  'Ask what is ripe before you drive out. Farm hours and crops change through the year.';

const CATEGORY_STATE_PAGES = [
  {
    urlSlug: 'cherry-picking-louisiana',
    state: 'Louisiana',
    label: 'Cherry Picking',
    filter: 'cherry-picking',
    keyword: 'cherry-picking',
    match: 'keyword',
    hub: '/find/cherry-picking-orchards-near-me',
    cityPage: '/find/cherry-picking-orchards-near-baton-rouge-louisiana',
    cityLabel: 'Cherry Picking Near Baton Rouge, Louisiana',
    season: 'Cherry picking is scarce in Louisiana. The closest reliable orchards are farther north, and any local season is short.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'blueberry-picking-virginia',
    state: 'Virginia',
    label: 'Blueberry Picking',
    filter: 'blueberry-picking',
    keyword: 'blueberry-picking',
    match: 'keyword',
    hub: '/find/blueberry-picking-orchards-near-me',
    cityPage: '/find/blueberry-picking-orchards-near-richmond-virginia',
    cityLabel: 'Blueberry Picking Near Richmond, Virginia',
    season: 'June into July, with farms in both the Piedmont and Tidewater regions.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'orchards-louisiana',
    state: 'Louisiana',
    label: 'Orchards',
    filter: 'Orchard',
    match: 'category',
    hub: '/find/',
    cityPage: '/find/apple-picking-orchards-near-baton-rouge-louisiana',
    cityLabel: 'Apple Picking Near Baton Rouge, Louisiana',
    season: 'Peaches in early summer, citrus in winter, and apples in fall where the climate allows.',
    tips: ORCHARD_TIP,
  },
  {
    urlSlug: 'strawberry-picking-north-dakota',
    state: 'North Dakota',
    label: 'Strawberry Picking',
    filter: 'strawberry-patch',
    keyword: 'strawberry-patch',
    match: 'keyword',
    hub: '/find/strawberry-patch-near-me',
    cityPage: '/find/strawberry-patch-near-bismarck-north-dakota',
    cityLabel: 'Strawberry Patch Near Bismarck, North Dakota',
    season: 'A short early-summer window, when the northern plains are warm enough for strawberries.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'cherry-picking-kansas',
    state: 'Kansas',
    label: 'Cherry Picking',
    filter: 'cherry-picking',
    keyword: 'cherry-picking',
    match: 'keyword',
    hub: '/find/cherry-picking-orchards-near-me',
    cityPage: '/find/cherry-picking-orchards-near-topeka-kansas',
    cityLabel: 'Cherry Picking Near Topeka, Kansas',
    season: 'June for the limited tart cherry operations in eastern Kansas. The window is short.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'blueberry-picking-arizona',
    state: 'Arizona',
    label: 'Blueberry Picking',
    filter: 'blueberry-picking',
    keyword: 'blueberry-picking',
    match: 'keyword',
    hub: '/find/blueberry-picking-orchards-near-me',
    cityPage: '/find/blueberry-picking-orchards-near-phoenix-arizona',
    cityLabel: 'Blueberry Picking Near Phoenix, Arizona',
    season: 'Arizona does not have a meaningful commercial blueberry season. The desert climate does not support the crop.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'cherry-picking-california',
    state: 'California',
    label: 'Cherry Picking',
    filter: 'cherry-picking',
    keyword: 'cherry-picking',
    match: 'keyword',
    hub: '/find/cherry-picking-orchards-near-me',
    cityPage: '/find/cherry-picking-orchards-near-sacramento-california',
    cityLabel: 'Cherry Picking Near Sacramento, California',
    season: 'Late April through late June depending on location, with valley orchards starting earliest and foothill farms running later.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'apple-picking-california',
    state: 'California',
    label: 'Apple Picking',
    filter: 'apple-picking',
    keyword: 'apple-picking',
    match: 'keyword',
    hub: '/find/apple-picking-orchards-near-me',
    cityPage: '/find/apple-picking-orchards-near-sacramento-california',
    cityLabel: 'Apple Picking Near Sacramento, California',
    season: 'August through November, with the season varying by elevation. Apple Hill near Placerville peaks in September and October.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'cherry-picking-nevada',
    state: 'Nevada',
    label: 'Cherry Picking',
    filter: 'cherry-picking',
    keyword: 'cherry-picking',
    match: 'keyword',
    hub: '/find/cherry-picking-orchards-near-me',
    cityPage: '/find/cherry-picking-orchards-near-carson-city-nevada',
    cityLabel: 'Cherry Picking Near Carson City, Nevada',
    season: 'A short early-summer window at higher elevation, when nights are still cool.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'blueberry-picking-kansas',
    state: 'Kansas',
    label: 'Blueberry Picking',
    filter: 'blueberry-picking',
    keyword: 'blueberry-picking',
    match: 'keyword',
    hub: '/find/blueberry-picking-orchards-near-me',
    cityPage: '/find/blueberry-picking-orchards-near-topeka-kansas',
    cityLabel: 'Blueberry Picking Near Topeka, Kansas',
    season: 'July for the limited number of growers who have amended the state\'s naturally alkaline soil.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'apple-picking-kansas',
    state: 'Kansas',
    label: 'Apple Picking',
    filter: 'apple-picking',
    keyword: 'apple-picking',
    match: 'keyword',
    hub: '/find/apple-picking-orchards-near-me',
    cityPage: '/find/apple-picking-orchards-near-topeka-kansas',
    cityLabel: 'Apple Picking Near Topeka, Kansas',
    season: 'September through October. The season runs shorter than in more eastern states because of plains weather.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'berry-picking-idaho',
    state: 'Idaho',
    label: 'Berry Picking',
    filter: 'berry-picking',
    keyword: 'berry-picking',
    match: 'keyword',
    hub: '/find/berry-picking-orchards-near-me',
    cityPage: '/find/berry-picking-orchards-near-boise-idaho',
    cityLabel: 'Berry Picking Near Boise, Idaho',
    season: 'Cultivated raspberries from July through August in the Treasure Valley, with wild huckleberries at higher elevations from late July into September.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'blueberry-picking-iowa',
    state: 'Iowa',
    label: 'Blueberry Picking',
    filter: 'blueberry-picking',
    keyword: 'blueberry-picking',
    match: 'keyword',
    hub: '/find/blueberry-picking-orchards-near-me',
    cityPage: '/find/blueberry-picking-orchards-near-des-moines-iowa',
    cityLabel: 'Blueberry Picking Near Des Moines, Iowa',
    season: 'A midsummer window, typically July, on the small number of blueberry plantings in the state.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'farms-kansas',
    state: 'Kansas',
    label: 'Farms',
    filter: 'Farm',
    match: 'category',
    hub: '/find/',
    cityPage: '/find/u-pick-farms-near-topeka-kansas',
    cityLabel: 'U-Pick Farms Near Topeka, Kansas',
    season: 'A compact summer season leading into the fall pumpkin harvest.',
    tips: FARM_TIP,
  },
  {
    urlSlug: 'farms-ohio',
    state: 'Ohio',
    label: 'Farms',
    filter: 'Farm',
    match: 'category',
    hub: '/find/',
    cityPage: '/find/u-pick-farms-near-columbus-ohio',
    cityLabel: 'U-Pick Farms Near Columbus, Ohio',
    season: 'Strawberries from late May, then blueberries and raspberries through the summer, with apples and pumpkins in the fall.',
    tips: FARM_TIP,
  },
  {
    urlSlug: 'orchards-kansas',
    state: 'Kansas',
    label: 'Orchards',
    filter: 'Orchard',
    match: 'category',
    hub: '/find/',
    cityPage: '/find/apple-picking-orchards-near-topeka-kansas',
    cityLabel: 'Apple Picking Near Topeka, Kansas',
    season: 'Cherries in midsummer where they are grown, and apples from September through October.',
    tips: ORCHARD_TIP,
  },
  {
    urlSlug: 'peach-picking-kansas',
    state: 'Kansas',
    label: 'Peach Picking',
    filter: 'peach-picking',
    keyword: 'peach-picking',
    match: 'keyword',
    hub: '/find/peach-picking-orchards-near-me',
    cityPage: '/find/peach-picking-orchards-near-topeka-kansas',
    cityLabel: 'Peach Picking Near Topeka, Kansas',
    season: 'July into August, with eastern Kansas orchards typically having the most reliable crops.',
    tips: PICKING_TIP,
  },
  {
    urlSlug: 'strawberry-picking-kansas',
    state: 'Kansas',
    label: 'Strawberry Picking',
    filter: 'strawberry-patch',
    keyword: 'strawberry-patch',
    match: 'keyword',
    hub: '/find/strawberry-patch-near-me',
    cityPage: '/find/strawberry-patch-near-topeka-kansas',
    cityLabel: 'Strawberry Patch Near Topeka, Kansas',
    season: 'Strawberries in late May, before the blackberry season that follows in June and July.',
    tips: PICKING_TIP,
  },
];

const CITY_ORCHARD_PAGES = [
  {
    source: '/find/orchards-near-columbia-south-carolina',
    urlSlug: 'orchards-near-columbia-south-carolina',
    city: 'Columbia',
    state: 'South Carolina',
    destination: '/find/all-orchards-in-south-carolina',
  },
  {
    source: '/find/orchards-near-bismarck-north-dakota',
    urlSlug: 'orchards-near-bismarck-north-dakota',
    city: 'Bismarck',
    state: 'North Dakota',
    destination: '/find/all-orchards-in-north-dakota',
  },
  {
    source: '/find/orchards-near-dover-delaware',
    urlSlug: 'orchards-near-dover-delaware',
    city: 'Dover',
    state: 'Delaware',
    destination: '/find/all-orchards-in-delaware',
  },
  {
    source: '/find/orchards-near-annapolis-maryland',
    urlSlug: 'orchards-near-annapolis-maryland',
    city: 'Annapolis',
    state: 'Maryland',
    destination: '/find/all-orchards-in-maryland',
  },
];

const RENAMED_REDIRECTS = [
  { source: '/find/you-pick-farms-near-bismarck-north-dakota', destination: '/find/u-pick-farms-near-bismarck-north-dakota' },
  { source: '/find/you-pick-farms-near-augusta-maine', destination: '/find/u-pick-farms-near-augusta-maine' },
  { source: '/find/you-pick-farms-near-carson-city-nevada', destination: '/find/u-pick-farms-near-carson-city-nevada' },
  { source: '/find/you-pick-farms-near-atlanta-georgia', destination: '/find/u-pick-farms-near-atlanta-georgia' },
  { source: '/find/pumpkin-patches-near-me', destination: '/find/pumpkin-patch-near-me' },
  { source: '/find/pumpkin-patches-near-salem-oregon', destination: '/find/pumpkin-patch-near-salem-oregon' },
  { source: '/find/pumpkin-patches-near-santa-fe-new-mexico', destination: '/find/pumpkin-patch-near-santa-fe-new-mexico' },
  { source: '/find/strawberry-picking-orchards-near-santa-fe-new-mexico', destination: '/find/strawberry-patch-near-santa-fe-new-mexico' },
  { source: '/find/strawberry-picking-orchards-near-denver-colorado', destination: '/find/strawberry-patch-near-denver-colorado' },
  { source: '/find/strawberry-picking-orchards-near-concord-new-hampshire', destination: '/find/strawberry-patch-near-concord-new-hampshire' },
];

const STATIC_REDIRECTS = [
  { source: '/listings', destination: '/partners' },
  { source: '/blog/apple-picking-season', destination: '/blog' },
];

function matchesCategoryState(item, page) {
  if (item.state !== page.state) return false;
  if (page.match === 'category') return item.category === page.filter;
  const keyword = page.keyword || page.filter;
  return Array.isArray(item.keywords) && item.keywords.includes(keyword);
}

function cityOrchardFarms(listings, page) {
  return listings.filter(
    (item) =>
      item.state === page.state &&
      (item.city || '').toLowerCase() === page.city.toLowerCase() &&
      (item.category === 'Orchard' || item.category === 'Farm')
  );
}

function plan(listings) {
  const restore = [];
  const redirect = [];

  CATEGORY_STATE_PAGES.forEach((page) => {
    const matches = listings.filter((item) => matchesCategoryState(item, page));
    const source = '/find/' + page.urlSlug;
    if (matches.length >= MIN_MATCHES) {
      restore.push(Object.assign({}, page, { kind: 'state', source, matches }));
    } else {
      redirect.push({
        source,
        destination: page.hub,
        reason: matches.length + ' matching listings in ' + page.state,
      });
    }
  });

  CITY_ORCHARD_PAGES.forEach((page) => {
    const inCity = cityOrchardFarms(listings, page);
    if (inCity.length >= MIN_MATCHES) {
      const stateMatches = listings.filter(
        (item) => item.state === page.state && item.category === 'Orchard'
      );
      restore.push(
        Object.assign({}, page, {
          kind: 'city',
          label: 'Orchards',
          filter: 'Orchard',
          matches: stateMatches,
          cityMatches: inCity,
          season: 'Use the map to see orchards across ' + page.state + ', then search your ZIP code for the closest one.',
          tips: ORCHARD_TIP,
        })
      );
    } else {
      redirect.push({
        source: page.source,
        destination: page.destination,
        reason: inCity.length + ' orchards or farms in ' + page.city,
      });
    }
  });

  RENAMED_REDIRECTS.forEach((entry) => {
    redirect.push(Object.assign({ reason: 'renamed category slug' }, entry));
  });
  STATIC_REDIRECTS.forEach((entry) => {
    redirect.push(Object.assign({ reason: 'replaced by the current hub' }, entry));
  });

  return { restore, redirect };
}

module.exports = {
  MIN_MATCHES,
  CATEGORY_STATE_PAGES,
  CITY_ORCHARD_PAGES,
  RENAMED_REDIRECTS,
  STATIC_REDIRECTS,
  plan,
};
