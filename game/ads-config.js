// Dominion Arena ad configuration — ONE place for ad IDs and frequency limits.
// To go live later: set testMode:false, provider:'adsense' (web) or 'admob' (Android/iOS wrapper),
// and paste YOUR OWN ad unit IDs below. Never use someone else's IDs.
// Web: Google AdSense / H5 Games Ads. Mobile wrapper: Google AdMob rewarded + interstitial + banner units.
// Until real IDs + approval exist, testMode shows clearly-labelled TEST ads and earns nothing.
window.DOMINION_ADS_CONFIG = {
  testMode: true,
  provider: "test", // "test" | "adsense" | "admob"
  ids: { banner: "", interstitial: "", rewarded: "" },
  frequency: {
    interstitialEveryMatches: 3, // at most once every 3 matches, between matches only
    neverAfterFirstMatch: true,
    revivePerMatch: 1,
    reviveCountdownSeconds: 5,
    reviveProtectionSeconds: 3
  },
  adsEnabledByDefault: true, // no consent popup on open; players can turn ads off in Settings
  personalizedAdsByDefault: false,
  childSafe: true, // request non-personalized / child-safe ads when true
  testAdSeconds: 3
};
