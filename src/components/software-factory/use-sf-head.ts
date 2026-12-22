// The Software Factory page's head tags: the shared marketing head composable with the
// page's constants, so the Open Graph, Twitter card and canonical tags come and go with
// the page.
import { useMarketingHead } from '@/components/marketing/use-marketing-head'
import { SF_DESCRIPTION, SF_OG_IMAGE, SF_ORIGIN, SF_PATH, SF_TITLE } from '@shared/software-factory'

export const useSfHead = (): void => {
    useMarketingHead({ title: SF_TITLE, description: SF_DESCRIPTION, path: SF_PATH, origin: SF_ORIGIN, image: SF_OG_IMAGE })
}
