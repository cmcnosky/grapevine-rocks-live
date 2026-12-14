# Grapevine street data

[OpenFreeMap](https://openfreemap.org/) provides the vector basemap. The schema is [© OpenMapTiles](https://openmaptiles.org/). Map data [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The local derived street database is provided under the same ODbL license.

[Download the derived street data](grapevine.json). The source is the OpenFreeMap planet snapshot 20261122_124456_pt, zoom 14, tiles x 3771–3775 and y 6600–6604. The extract keeps street centerlines and shortened names, water features, selected land cover, rail lines, and building outlines near the venues. Coordinates follow Web Mercator in local tile units. Each array contains the tile offsets from (3773,6602), SVG path strings by layer in 4096 units per tile, and label priority, text, and line coordinates.

[Leaflet 1.9.4](https://leafletjs.com/) handles navigation. See the [BSD license](Leaflet-LICENSE.txt).
