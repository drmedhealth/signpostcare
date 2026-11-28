/**
 * Widget core (ES module, `carecompass.core.js`). Defines <care-compass>.
 * Loaded by the classic loader (`carecompass.js`) or directly with
 * <script type="module">. The 3D avatar and the relay client are separate
 * chunks fetched only when needed.
 */
import { defineCareCompass } from "./element";

defineCareCompass();
