# Redirect loading ads

Valid shared-domain and prefixed short links opened by a browser now display a
three-second loading page with the previous Adsterra native-banner unit. The
ad request is asynchronous, and redirect timing does not depend on whether it
loads, is blocked, or receives an impression. The normal HTTP redirect remains
for API callers, non-browser clients and link-preview crawlers; click counting
and link lookup run once, before the interstitial. Invalid links keep the existing
not-found behavior. The API redirect handler is unchanged.

The loading component lives inside the redirect segment's `_components/loading.tsx`
and is rendered explicitly **after** validation. Do not move it to an automatic
App Router `loading.tsx` boundary: streaming a loading fallback before lookup
can convert a 307 or 404 HTTP response into a 200 response for HTTP clients.

Set the server environment variable `TINYUR_REDIRECT_ADS_ENABLED=false` and
restart the application to restore immediate redirects while leaving the original
Adsterra code available. The Google AdSense verification tag is untouched and
no Google ad unit was added to the redirect flow.

Before releasing: confirm the Adsterra placement is still active for TinyUR and
permitted for short-link interstitials, review the applicable consent choices
before turning ads on in regulated regions, and check whether restoring Adsterra
would affect any ongoing AdSense review. Do not count, simulate, or force ad
impressions; allow the ad network to determine valid, viewable impressions.
