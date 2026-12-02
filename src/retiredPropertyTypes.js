/**
 * Property types that are never shown anywhere, by id, so a rename on EACH can't bring one back.
 *
 * Unspecified (main type 50, its one subtype 129) is EACH's "no type given" bucket, not a kind of
 * property. buildPropertyTypes leaves these ids out of every catalog it builds, so they vanish from
 * property cards, the detail page and its heading, requirements, pickers and menus in the app,
 * property-pub's SSR and 4prop PHP (which reads property-pub's enhanced property) together. Their
 * listing addresses 301 to the same search with no type (@4prop/seo-enhance addressRegister.js,
 * PHP `addressRegisterRedirectPath`).
 */
export const RETIRED_TYPE_IDS = Object.freeze([50]);
export const RETIRED_SUBTYPE_IDS = Object.freeze([129]);

const retiredTypes = new Set(RETIRED_TYPE_IDS);
const retiredSubtypes = new Set(RETIRED_SUBTYPE_IDS);

/** @param {number|string} id a main type id */
export function isRetiredPropertyType(id) {
  return retiredTypes.has(Number(id));
}

/**
 * @param {number|string} id a subtype id
 * @param {number|string} [parentId] its main type, which retires it too
 */
export function isRetiredSubtype(id, parentId) {
  return retiredSubtypes.has(Number(id)) || (parentId != null && isRetiredPropertyType(parentId));
}
