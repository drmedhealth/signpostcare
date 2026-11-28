/**
 * Widget core (ES module, `signpostcare.core.js`). Defines <signpost-care>.
 * Loaded by the classic loader (`signpostcare.js`) or directly with
 * <script type="module">. The 3D avatar and the relay client are separate
 * chunks fetched only when needed.
 */
import { defineSignpostCare } from "./element";

defineSignpostCare();
