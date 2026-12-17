# Campaign interiors and trench crossings

Run the following from `Canopy/Source` to repeat the offline check.

```powershell
node build.cjs --qa --out=Checks/Detail02.html
node pacific-detail-qa.cjs
```

The test activates the campaign scenery, checks the instance matrices and passes a walking capsule down the center of each of four covered crossings at 36 positions per crossing. It checks that deactivation removes the extra walls and hides the furnishings. It then reactivates the same geometry and moves the diagnostic camera to five locations.

* `quarters.jpg` and `ledger.jpg` show the station desk, field chart, work clothes and draped mosquito net.
* `home.jpg` shows a village sleeping area, household utensils and shelf.
* `dugout.jpg` and `crossing.jpg` show the lower and upper routes through the trench network.
* `detail.json` records the route checks and totals across the entire scenery group. The draw count there is the number of batches before distance and camera culling. It does not measure frame rate.

The covered stores use the existing excavated bridge passages. The terrain and crossing deck heights remain unchanged. The puddles use a glossy material and the nearest hanging lantern casts a warm, flickering light. Desk paperwork, illustrated maps, clothing and shrine objects are scenery. The original seats, supplies, notes and room interactions stay in place. The route check samples the centerline. It does not certify every approach angle or all furniture placements.
