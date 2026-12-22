/* Free tools: questions, scope wording and checks.
 * Everything here is plain rules. No AI and no server: answers never leave the browser.
 * Bathroom and kitchen questions mirror the ScopeSnap app's room questions.
 */
(function (root) {
  'use strict';

  var TBC = 'Not sure yet';
  var KEEP = 'Keep existing';
  var ERA = { id: 'era', l: 'Age of the home', o: ['Pre-1950', '1950 to 1990', 'After 1990', TBC] };

  function open(v) { return v == null || v === '' || v === TBC || (Array.isArray(v) && !v.length); }
  function isNew(v) { return !open(v) && v !== KEEP && !/^No /.test(v) && v !== 'None'; }
  function low(v) { return String(v).charAt(0).toLowerCase() + String(v).slice(1); }
  function has(v, x) { return Array.isArray(v) && v.indexOf(x) >= 0; }
  function joinList(a) {
    if (a.length < 2) return a.join('');
    return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  }

  /* Collects lines under trades, in a fixed site order. */
  function book(order) {
    var map = {};
    return {
      add: function (trade, line) { (map[trade] = map[trade] || []).push(line); },
      list: function () {
        return order.filter(function (t) { return map[t]; }).map(function (t) { return { trade: t, lines: map[t] }; });
      }
    };
  }

  var asbestos = 'Home built before 1990: check for asbestos before any demolition.';

  /* ───────────── BATHROOM ───────────── */
  var bathroom = {
    key: 'bathroom',
    name: 'Bathroom scope of works',
    groups: [
      { title: 'The job', q: [
        ERA,
        { id: 'layout', l: 'Is the layout changing?', o: ['Keep current layout', 'Move fixtures within room', 'Full reconfigure', TBC] },
        { id: 'plumbing', l: 'Plumbing relocation required?', o: ['Yes', 'No', TBC], when: function (a) { return a.layout && a.layout !== 'Keep current layout'; } },
        { id: 'supply', l: 'Who supplies the fixtures and tiles?', o: ['Builder', 'Owner', 'Mixed', TBC] }
      ] },
      { title: 'Shower and bath', q: [
        { id: 'shower', l: 'Shower', o: ['Walk-in (hobless)', 'Recessed shower with hob', 'Shower over bath', 'No shower', KEEP, TBC] },
        { id: 'screen', l: 'Shower screen', o: ['Frameless', 'Semi-frameless', 'Framed', 'Fixed panel', 'None', KEEP, TBC], when: function (a) { return a.shower && a.shower !== 'No shower'; } },
        { id: 'drain', l: 'Shower drain', o: ['Standard floor waste', 'Linear (strip) drain', KEEP, TBC], when: function (a) { return isNew(a.shower); } },
        { id: 'head', l: 'Shower head', o: ['Wall-mounted', 'Rail shower', 'Ceiling-mounted', 'Combination', KEEP, TBC], when: function (a) { return a.shower && a.shower !== 'No shower'; } },
        { id: 'niche', l: 'Shower niche?', o: ['Yes', 'No', TBC], when: function (a) { return isNew(a.shower); } },
        { id: 'bath', l: 'Bath', o: ['Freestanding', 'Built-in', 'No bath', KEEP, TBC] }
      ] },
      { title: 'Vanity and toilet', q: [
        { id: 'vanity', l: 'Vanity', o: ['Wall-hung', 'Floor-standing', 'Semi-recessed basin', 'No vanity', KEEP, TBC] },
        { id: 'top', l: 'Vanity top', o: ['Stone', 'Porcelain', 'Laminate', 'Moulded basin top', TBC], when: function (a) { return isNew(a.vanity); } },
        { id: 'mirror', l: 'Mirror', o: ['Mirror', 'Mirror cabinet', 'No mirror', KEEP, TBC] },
        { id: 'toilet', l: 'Toilet', o: ['Close-coupled', 'Back-to-wall', 'Wall-faced (in-wall cistern)', 'Wall-hung (in-wall cistern)', 'No toilet', KEEP, TBC] }
      ] },
      { title: 'Finishes', q: [
        { id: 'walls', l: 'Wall tiling', o: ['Full height', 'Half height', 'Shower area + skirting', 'Skirting only', KEEP, TBC] },
        { id: 'floor', l: 'Floor finish', o: ['Tiles', KEEP, TBC] },
        { id: 'paint', l: 'Painting required?', o: ['Yes', 'No', TBC] }
      ] },
      { title: 'Electrical and air', q: [
        { id: 'elec', l: 'Electrical work required?', o: ['Yes', 'No', TBC] },
        { id: 'lights', l: 'Lighting', multi: true, o: ['Downlights', 'Wall lights', 'LED strip', 'Mirror light', KEEP, TBC] },
        { id: 'vent', l: 'Ventilation', o: ['Exhaust fan ducted outside', '3-in-1 heat, fan, light', 'Window only', KEEP, TBC] },
        { id: 'heat', l: 'Underfloor heating?', o: ['Electric underfloor heating', 'None', KEEP, TBC] },
        { id: 'rail', l: 'Heated towel rail?', o: ['Yes', 'No', TBC] }
      ] }
    ],
    build: function (a) {
      var s = book(['Preliminaries', 'Demolition', 'Carpentry', 'Plumbing', 'Electrical', 'Wall linings', 'Waterproofing', 'Tiling', 'Vanity and mirror', 'Shower screen', 'Painting', 'Completion']);
      var pc = [], ps = [];
      var own = a.supply === 'Owner';
      var sup = own ? 'Install owner-supplied ' : 'Supply and install ';
      var moved = a.layout === 'Move fixtures within room' || a.layout === 'Full reconfigure';
      var newShower = isNew(a.shower), newFloor = a.floor === 'Tiles', newWalls = isNew(a.walls);
      var inWall = /in-wall/.test(a.toilet || '');

      s.add('Preliminaries', 'Protect floors and the access path to the bathroom.');
      s.add('Preliminaries', 'Isolate water and power to the work area before strip-out.');

      var out = [];
      if (newShower || a.shower === 'No shower') out.push('shower');
      if (isNew(a.bath) || a.bath === 'No bath') out.push('bath (if existing)');
      if (isNew(a.vanity) || a.vanity === 'No vanity') out.push('vanity');
      if (isNew(a.toilet) || a.toilet === 'No toilet') out.push('toilet');
      if (newWalls) out.push('wall tiles');
      if (newFloor) out.push('floor finish');
      if (out.length) {
        s.add('Demolition', 'Remove existing ' + joinList(out) + '.');
        s.add('Demolition', 'Remove demolition waste from site.');
      }

      if (a.layout === 'Full reconfigure') s.add('Carpentry', 'Alter framing to suit the new bathroom layout.');
      if (inWall) s.add('Carpentry', 'Frame the wall to take an in-wall cistern.');
      if (a.niche === 'Yes') s.add('Carpentry', 'Frame a recessed shower niche.');
      var nog = [];
      if (a.vanity === 'Wall-hung') nog.push('wall-hung vanity');
      if (isNew(a.screen)) nog.push('shower screen');
      if (a.rail === 'Yes') nog.push('heated towel rail');
      if (nog.length) s.add('Carpentry', 'Install noggings to support the ' + joinList(nog) + '.');

      if (a.plumbing === 'Yes') s.add('Plumbing', 'Relocate water and waste points to suit the new layout.');
      if (newShower || isNew(a.vanity) || isNew(a.toilet) || isNew(a.bath)) s.add('Plumbing', 'Rough-in and fit-off plumbing to new fixtures.');
      if (newShower) s.add('Plumbing', sup + 'shower mixer' + (isNew(a.head) ? ' and ' + low(a.head) + (a.head === 'Rail shower' ? '' : ' shower head') : '') + '.');
      if (isNew(a.drain)) s.add('Plumbing', 'Install ' + (a.drain === 'Standard floor waste' ? 'standard floor waste' : 'linear strip drain') + ' to the shower.');
      if (isNew(a.bath)) s.add('Plumbing', sup + low(a.bath) + ' bath with waste and tapware.');
      if (isNew(a.vanity)) s.add('Plumbing', 'Connect vanity basin, waste and tapware.');
      if (isNew(a.toilet)) s.add('Plumbing', sup + low(a.toilet) + ' toilet suite.');

      if (a.elec === 'Yes') s.add('Electrical', 'Rough-in and fit-off electrical for the new bathroom.');
      var lights = (a.lights || []).filter(isNew);
      if (lights.length) s.add('Electrical', sup + joinList(lights.map(low)) + '.');
      if (a.vent === 'Exhaust fan ducted outside') s.add('Electrical', sup + 'exhaust fan ducted to outside.');
      if (a.vent === '3-in-1 heat, fan, light') s.add('Electrical', sup + '3-in-1 heat, fan and light unit, ducted to outside.');
      if (a.heat === 'Electric underfloor heating') s.add('Electrical', sup + 'electric underfloor heating with thermostat.');
      if (a.rail === 'Yes') s.add('Electrical', sup + 'heated towel rail.');

      if (newWalls || newShower) s.add('Wall linings', 'Replace wall linings with wet area sheeting where linings are removed.');
      if (newShower || newFloor || newWalls) {
        s.add('Waterproofing', 'Waterproof wet areas by a suitably licensed applicator before tiling.');
        s.add('Waterproofing', 'Provide waterproofing certificate or statement at completion.');
      }
      if (newFloor) s.add('Tiling', 'Prepare floor, lay screed to falls and tile bathroom floor.');
      if (newWalls) s.add('Tiling', { 'Full height': 'Tile walls full height.', 'Half height': 'Tile walls to half height.', 'Shower area + skirting': 'Tile shower walls full height with a tiled skirting to the rest of the room.', 'Skirting only': 'Install tiled skirting.' }[a.walls]);
      if (a.niche === 'Yes') s.add('Tiling', 'Tile shower niche.');
      if (newFloor || newWalls) s.add('Tiling', 'Grout, and silicone all junctions and corners.');

      if (isNew(a.vanity)) s.add('Vanity and mirror', sup + low(a.vanity) + ' vanity' + (isNew(a.top) ? ' with ' + (a.top === 'Moulded basin top' ? 'moulded basin top' : low(a.top) + ' top') : '') + '.');
      if (isNew(a.mirror)) s.add('Vanity and mirror', sup + low(a.mirror) + '.');
      if (isNew(a.screen)) s.add('Shower screen', 'Measure, supply and install ' + low(a.screen) + (a.screen === 'Fixed panel' ? ' shower screen' : ' shower screen') + ' after tiling.');
      if (a.paint === 'Yes') s.add('Painting', 'Prepare and paint ceiling, untiled walls, door and trims.');
      s.add('Completion', 'Test all plumbing and electrical fittings, clean and hand over.');

      if (!own) {
        if (newFloor || newWalls) pc.push('Tiles (supply rate per m²)');
        if (isNew(a.vanity)) pc.push('Vanity and top');
        if (isNew(a.toilet)) pc.push('Toilet suite');
        if (isNew(a.bath)) pc.push('Bath');
        if (newShower || isNew(a.vanity) || isNew(a.bath)) pc.push('Tapware and shower fittings');
        if (isNew(a.mirror)) pc.push('Mirror or mirror cabinet');
        if (lights.length) pc.push('Light fittings');
        if (a.rail === 'Yes') pc.push('Heated towel rail');
        pc.push('Accessories (hooks, rails, toilet roll holder)');
      }
      if (moved || a.plumbing === 'Yes') ps.push('Plumbing relocation under floor or slab');
      ps.push('Repairs to framing or floor found after strip-out');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') ps.push('Asbestos testing and removal');

      var ex = ['Work outside the bathroom, apart from making good where listed'];
      if (own) ex.push('Supply of fixtures and tiles (by owner)');
      if (a.paint === 'No') ex.push('Painting');
      if (a.elec === 'No') ex.push('Electrical work, apart from items listed');
      if (a.plumbing === 'No') ex.push('Moving plumbing points');
      return { scope: s.list(), pc: pc, ps: ps, ex: ex };
    },
    flags: function (a) {
      var f = [];
      if ((a.layout === 'Move fixtures within room' || a.layout === 'Full reconfigure') && a.plumbing === 'No') f.push('The layout is changing but no plumbing relocation is included. Confirm which is right.');
      if (/in-wall/.test(a.toilet || '')) f.push('In-wall cistern: confirm the wall has the framing depth or cavity to take it.');
      if (isNew(a.walls) && a.floor === KEEP) f.push('Tiling walls but keeping the floor: confirm the waterproofing approach at the junction.');
      if (a.shower === 'Walk-in (hobless)') f.push('Hobless shower: confirm floor set-down and falls.');
      if (a.vent === 'Window only') f.push('Window ventilation only: confirm this is suitable for the room.');
      if (a.supply === 'Owner' || a.supply === 'Mixed') f.push('Owner-supplied items: confirm who carries delivery dates, breakages and warranty.');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') f.push(asbestos);
      return f;
    },
    missed: ['Straightening walls and floors after strip-out', 'Moving the floor waste', 'Exhaust ducting run and where it exits', 'Door height or undercut after the new floor goes in', 'Making good adjoining rooms', 'Hot water capacity', 'Switchboard upgrade', 'Temporary bathroom while work is on', 'Skip location, access and parking']
  };

  /* ───────────── KITCHEN ───────────── */
  var kitchen = {
    key: 'kitchen',
    name: 'Kitchen scope of works',
    groups: [
      { title: 'The job', q: [
        ERA,
        { id: 'layout', l: 'Is the kitchen layout changing?', o: ['Keep current layout', 'Change within this room', 'Relocate kitchen', TBC] },
        { id: 'plumbing', l: 'Plumbing work required?', o: ['Yes', 'No', TBC] },
        { id: 'gas', l: 'Gas at the property?', o: ['Yes', 'No', TBC] }
      ] },
      { title: 'Cabinets and tops', q: [
        { id: 'cab', l: 'Cabinetry', o: ['New cabinetry', 'Keep existing cabinetry', TBC] },
        { id: 'style', l: 'Cabinet door style', o: ['Flat', 'Shaker', TBC], when: function (a) { return a.cab === 'New cabinetry'; } },
        { id: 'finish', l: 'Cabinet finish', o: ['Laminate', 'Two-pack', 'Timber', 'Timber veneer', TBC], when: function (a) { return a.cab === 'New cabinetry'; } },
        { id: 'over', l: 'Overhead cupboards', o: ['To ceiling', 'Standard height', 'No overheads', KEEP, TBC] },
        { id: 'island', l: 'Island bench?', o: ['Yes', 'No', TBC] },
        { id: 'bench', l: 'Benchtop', o: ['Stone', 'Porcelain', 'Natural stone', 'Timber', 'Laminate', 'Solid surface', 'Stainless steel', KEEP, TBC] },
        { id: 'splash', l: 'Splashback', o: ['Tiles', 'Glass', 'Stone', 'Porcelain', 'None', KEEP, TBC] }
      ] },
      { title: 'Sink and appliances', q: [
        { id: 'sink', l: 'Sink', o: ['Undermount', 'Inset (drop-in)', "Butler's (farmhouse)", KEEP, TBC] },
        { id: 'tap', l: 'Tapware', o: ['Mixer', 'Wall-mounted', KEEP, TBC] },
        { id: 'apps', l: 'New appliances', multi: true, o: ['Oven', 'Gas cooktop', 'Electric cooktop', 'Induction cooktop', 'Rangehood', 'Dishwasher', 'Fridge', 'Microwave', KEEP, TBC] },
        { id: 'appsby', l: 'Appliances supplied by', o: ['Builder', 'Owner', 'Mixed', TBC], when: function (a) { return (a.apps || []).some(isNew); } },
        { id: 'hood', l: 'Rangehood', o: ['Ducted to outside', 'Recirculating', TBC], when: function (a) { return has(a.apps, 'Rangehood'); } }
      ] },
      { title: 'Finishes and electrical', q: [
        { id: 'floor', l: 'Floor finish', o: ['Tiles', 'Hybrid', 'Vinyl plank', 'Laminate', 'Engineered timber', 'Solid timber', KEEP, TBC] },
        { id: 'elec', l: 'Electrical work required?', o: ['Yes', 'No', TBC] },
        { id: 'lights', l: 'Lighting', multi: true, o: ['Downlights', 'Pendants', 'LED strip', KEEP, TBC] },
        { id: 'paint', l: 'Painting required?', o: ['Yes', 'No', TBC] }
      ] }
    ],
    build: function (a) {
      var s = book(['Preliminaries', 'Demolition', 'Carpentry', 'Plumbing and gas', 'Electrical', 'Wall linings', 'Cabinetry', 'Benchtops', 'Splashback', 'Flooring', 'Appliances', 'Painting', 'Completion']);
      var pc = [], ps = [];
      var apps = (a.apps || []).filter(isNew);
      var newCab = a.cab === 'New cabinetry', newBench = isNew(a.bench), newSplash = isNew(a.splash), newFloor = isNew(a.floor);
      var moved = a.layout === 'Change within this room' || a.layout === 'Relocate kitchen';
      var cook = ['Gas cooktop', 'Electric cooktop', 'Induction cooktop'].filter(function (x) { return has(apps, x); });

      s.add('Preliminaries', 'Protect floors and the access path to the kitchen.');
      s.add('Preliminaries', 'Isolate water, power and gas (if connected) before strip-out.');
      var out = [];
      if (newCab) out.push('cabinetry');
      if (newBench) out.push('benchtops');
      if (newSplash) out.push('splashback');
      if (isNew(a.sink)) out.push('sink');
      if (apps.length) out.push('appliances being replaced');
      if (newFloor) out.push('floor finish');
      if (out.length) {
        s.add('Demolition', 'Remove existing ' + joinList(out) + '.');
        s.add('Demolition', 'Remove demolition waste from site.');
      }
      if (a.layout === 'Relocate kitchen') s.add('Carpentry', 'Prepare the new kitchen location and make good the old one.');
      if (newCab) s.add('Carpentry', 'Check walls for straightness and install support for cabinets.');

      if (a.plumbing === 'Yes') s.add('Plumbing and gas', moved ? 'Relocate water and waste points to suit the new layout.' : 'Complete plumbing rough-in and fit-off for the kitchen.');
      if (isNew(a.sink)) s.add('Plumbing and gas', 'Supply and install ' + low(a.sink) + ' sink.');
      if (isNew(a.tap)) s.add('Plumbing and gas', 'Supply and install ' + (a.tap === 'Mixer' ? 'sink mixer' : 'wall-mounted tapware') + '.');
      if (has(apps, 'Dishwasher')) s.add('Plumbing and gas', 'Connect dishwasher to water and waste.');
      if (has(apps, 'Gas cooktop')) s.add('Plumbing and gas', 'Connect gas cooktop by a licensed gas fitter.');

      if (a.elec === 'Yes') s.add('Electrical', 'Rough-in and fit-off electrical for the new kitchen, including appliance circuits.');
      var lights = (a.lights || []).filter(isNew);
      if (lights.length) s.add('Electrical', 'Supply and install ' + joinList(lights.map(low)) + '.');
      if (has(apps, 'Induction cooktop') || has(apps, 'Electric cooktop')) s.add('Electrical', 'Provide a suitable circuit for the ' + low(cook.filter(function (c) { return c !== 'Gas cooktop'; })[0]) + '.');
      if (newCab || newSplash) s.add('Wall linings', 'Patch and make good wall linings after strip-out.');

      if (newCab) {
        s.add('Cabinetry', 'Supply and install new kitchen cabinetry' + (isNew(a.finish) ? ' in ' + low(a.finish) : '') + (isNew(a.style) ? ' with ' + low(a.style) + ' doors' : '') + '.');
        if (a.over === 'To ceiling' || a.over === 'Standard height') s.add('Cabinetry', 'Include overhead cupboards ' + (a.over === 'To ceiling' ? 'to ceiling' : 'at standard height') + '.');
        if (a.island === 'Yes') s.add('Cabinetry', 'Include island bench.');
        s.add('Cabinetry', 'Check measure on site before manufacture.');
      } else if (a.cab === 'Keep existing cabinetry') s.add('Cabinetry', 'Existing cabinetry to remain. Protect during works.');
      if (newBench) {
        s.add('Benchtops', 'Template, supply and install ' + low(a.bench) + ' benchtops' + (a.island === 'Yes' ? ', including island' : '') + '.');
        s.add('Benchtops', 'Include cut-outs for sink' + (cook.length ? ', cooktop' : '') + ' and tapware.');
      }
      if (newSplash) s.add('Splashback', 'Supply and install ' + (a.splash === 'Tiles' ? 'tiled' : low(a.splash)) + ' splashback.');
      if (newFloor) s.add('Flooring', 'Prepare subfloor and lay ' + (a.floor === 'Tiles' ? 'floor tiles' : low(a.floor) + ' flooring') + '.');
      if (apps.length) s.add('Appliances', (a.appsby === 'Owner' ? 'Install owner-supplied ' : a.appsby === 'Builder' ? 'Supply and install ' : 'Install ') + joinList(apps.map(low)) + '.');
      if (a.hood === 'Ducted to outside') s.add('Appliances', 'Duct rangehood to outside.');
      if (a.paint === 'Yes') s.add('Painting', 'Prepare and paint ceiling, walls and trims.');
      s.add('Completion', 'Test all plumbing, gas, electrical and appliances, clean and hand over.');

      if (newCab) pc.push('Cabinet handles');
      if (newBench) pc.push('Benchtop material');
      if (newSplash) pc.push('Splashback material');
      if (isNew(a.sink) || isNew(a.tap)) pc.push('Sink and tapware');
      if (apps.length && a.appsby !== 'Owner') pc.push('Appliances');
      if (newFloor) pc.push('Floor finish (supply rate per m²)');
      if (lights.length) pc.push('Light fittings');
      if (moved) ps.push('Service relocation under floor or slab');
      ps.push('Repairs to walls or floor found after strip-out');
      if (a.elec !== 'No') ps.push('Switchboard upgrade if required');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') ps.push('Asbestos testing and removal');
      var ex = ['Work outside the kitchen, apart from making good where listed'];
      if (apps.length && a.appsby === 'Owner') ex.push('Supply of appliances (by owner)');
      if (a.paint === 'No') ex.push('Painting');
      if (a.elec === 'No') ex.push('Electrical work, apart from items listed');
      if (a.plumbing === 'No') ex.push('Moving plumbing points');
      return { scope: s.list(), pc: pc, ps: ps, ex: ex };
    },
    flags: function (a) {
      var f = [];
      if ((a.layout === 'Change within this room' || a.layout === 'Relocate kitchen') && a.plumbing === 'No') f.push('The layout is changing but no plumbing work is included. Confirm which is right.');
      if (has(a.apps, 'Induction cooktop')) f.push('Induction cooktop: confirm electrical capacity' + (a.gas === 'Yes' ? ' and gas cap-off.' : '.'));
      if (has(a.apps, 'Gas cooktop') && a.gas === 'No') f.push('Gas cooktop selected but no gas at the property. Confirm supply.');
      if (a.cab === 'Keep existing cabinetry' && ['Stone', 'Natural stone', 'Porcelain'].indexOf(a.bench) >= 0) f.push('Heavy benchtop on existing cabinetry: confirm the carcasses can support it.');
      if (a.hood === 'Ducted to outside') f.push('Ducted rangehood: confirm the duct path and where it exits.');
      if (a.appsby === 'Owner' || a.appsby === 'Mixed') f.push('Owner-supplied appliances: get model numbers before cabinetry is made.');
      if (a.cab === 'Keep existing cabinetry' && isNew(a.floor)) f.push('New floor with existing cabinetry: confirm whether flooring runs under or up to the cabinets.');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') f.push(asbestos);
      return f;
    },
    missed: ['Switchboard capacity', 'Capping off old gas or water points', 'Flooring missing under old cabinets', 'Wall repairs after splashback removal', 'Bulkheads and cornices', 'Benchtop access and lifting', 'Water point for the fridge', 'Appliance delivery and disposal of old ones', 'Temporary kitchen while work is on']
  };

  /* ───────────── GENERAL ───────────── */
  var WORK = {
    'Demolition': [['Internal strip-out', 'Strip out internal linings, fixtures and fittings to the work area.'], ['Remove walls', 'Remove walls as marked on plan or agreed on site.'], ['Remove floor finishes', 'Remove existing floor finishes and prepare for new.'], ['External demolition', 'Demolish external structures as agreed.'], ['Waste removal', 'Remove demolition waste from site.']],
    'Site works and concrete': [['Excavation', 'Excavate and prepare site to required levels.'], ['Footings', 'Form and pour footings to engineer\'s details.'], ['Concrete slab', 'Form, reinforce and pour slab to engineer\'s details.'], ['Drainage', 'Install site drainage and connect to an approved discharge point.'], ['Retaining', 'Build retaining walls to approved details.']],
    'Framing and structure': [['Wall framing', 'Supply and install wall framing.'], ['Floor framing', 'Supply and install floor framing.'], ['Roof framing', 'Supply and install roof framing or trusses.'], ['Structural beams', 'Install structural beams and supports to engineer\'s details, with temporary propping.']],
    'Roofing': [['New roof covering', 'Supply and install new roof covering, insulation blanket and flashings.'], ['Roof repairs', 'Repair existing roof and replace damaged sections.'], ['Gutters and downpipes', 'Supply and install gutters and downpipes, connected to stormwater.'], ['Fascia and eaves', 'Replace or install fascia and eaves linings.']],
    'External walls': [['Cladding', 'Supply and install external cladding with wrap, flashings and trims.'], ['Brickwork', 'Supply and lay brickwork, including ties and flashings.'], ['Render', 'Prepare and render external walls.']],
    'Windows and doors': [['New windows', 'Supply and install new windows, flashed and sealed.'], ['External doors', 'Supply and install external doors, frames and hardware.'], ['Internal doors', 'Supply and install internal doors, jambs and hardware.'], ['Sliding or stacker doors', 'Supply and install sliding or stacker doors, including head support as required.']],
    'Plumbing and gas': [['Rough-in', 'Complete plumbing rough-in to new fixtures.'], ['Fit-off', 'Fit off plumbing fixtures and tapware.'], ['Hot water unit', 'Supply and install hot water unit.'], ['Gas work', 'Complete gas work by a licensed gas fitter.'], ['Sewer or septic', 'Connect to sewer or on-site wastewater system.']],
    'Electrical': [['Rough-in', 'Complete electrical rough-in.'], ['Lights and power', 'Supply and install lights, switches and power points.'], ['Switchboard upgrade', 'Upgrade switchboard to suit the new work.'], ['Data and TV', 'Install data and TV points.'], ['Smoke alarms', 'Supply and install smoke alarms as required.']],
    'Heating and cooling': [['Split system', 'Supply and install split system air conditioning.'], ['Ducted system', 'Supply and install ducted heating and cooling.'], ['Extend existing system', 'Extend existing ducted system to new areas, subject to capacity.']],
    'Insulation and linings': [['Insulation', 'Supply and install wall and ceiling insulation.'], ['Plasterboard', 'Supply and install plasterboard, set and sand ready for paint.'], ['Cornice', 'Supply and install cornice to match or as selected.'], ['Skirting and architraves', 'Supply and install skirting and architraves.']],
    'Wet areas': [['Waterproofing', 'Waterproof wet areas by a suitably licensed applicator and provide a certificate or statement.'], ['Wall tiling', 'Tile wet area walls as selected.'], ['Floor tiling', 'Prepare, screed to falls and tile wet area floors.'], ['Bathroom fit-out', 'Supply and install vanity, toilet, shower screen and accessories.']],
    'Kitchen and joinery': [['Kitchen cabinetry', 'Supply and install kitchen cabinetry.'], ['Benchtops', 'Template, supply and install benchtops.'], ['Laundry cabinetry', 'Supply and install laundry cabinetry.'], ['Robes and storage', 'Supply and install robes and built-in storage.']],
    'Flooring': [['Timber or hybrid', 'Prepare subfloor and lay timber or hybrid flooring.'], ['Carpet', 'Supply and lay carpet and underlay.'], ['Tiles', 'Prepare subfloor and lay floor tiles.'], ['Polished concrete', 'Grind, seal and polish concrete floor.']],
    'Painting': [['Internal painting', 'Prepare and paint ceilings, walls, doors and trims.'], ['External painting', 'Prepare and paint external surfaces.']],
    'Outdoor': [['Deck', 'Build deck, including footings, framing, boards and fixings.'], ['Pergola or verandah', 'Build pergola or verandah to approved details.'], ['Paving', 'Prepare base and lay paving.'], ['Fencing', 'Supply and install fencing.']]
  };
  var TRADES = Object.keys(WORK);
  var general = {
    key: 'general',
    name: 'Scope of works',
    groups: [
      { title: 'The job', q: [
        { id: 'type', l: 'What kind of job is it?', o: ['Renovation', 'Extension', 'Second storey', 'Granny flat', 'New build', 'Shed or garage', 'Deck or outdoor', 'Repairs'] },
        ERA,
        { id: 'plans', l: 'Are there plans?', o: ['Approved plans', 'Concept plans', 'No plans yet', TBC] },
        { id: 'lived', l: 'Will people live there during the work?', o: ['Yes', 'No', TBC] },
        { id: 'trades', l: 'Which work is involved?', multi: true, plain: true, o: TRADES }
      ] },
      { title: 'What each trade is doing', empty: 'Pick the work involved above and the details show here.', q: TRADES.map(function (t, i) {
        return { id: 't' + i, l: t, multi: true, plain: true, o: WORK[t].map(function (x) { return x[0]; }), when: function (a) { return has(a.trades, t); } };
      }) }
    ],
    build: function (a) {
      var s = book(['Preliminaries'].concat(TRADES, ['Completion']));
      var ps = [], pc = [];
      s.add('Preliminaries', 'Set up site, protect existing areas and allow for site amenities and waste.');
      if (a.lived === 'Yes') s.add('Preliminaries', 'Keep the home safe and livable during work, with dust control and agreed access.');
      TRADES.forEach(function (t, i) {
        if (!has(a.trades, t)) return;
        var picks = a['t' + i] || [];
        if (!picks.length) s.add(t, t + ' work included. Details to be confirmed.');
        WORK[t].forEach(function (x) { if (picks.indexOf(x[0]) >= 0) s.add(t, x[1]); });
      });
      s.add('Completion', 'Test services, clean site and hand over with certificates and manuals.');
      if (has(a.trades, 'Wet areas') || has(a.trades, 'Flooring')) pc.push('Tiles and floor finishes (supply rate per m²)');
      if (has(a.trades, 'Plumbing and gas') || has(a.trades, 'Wet areas')) pc.push('Plumbing fixtures and tapware');
      if (has(a.trades, 'Kitchen and joinery')) pc.push('Appliances, benchtops and handles');
      if (has(a.trades, 'Electrical')) pc.push('Light fittings');
      if (has(a.trades, 'Windows and doors')) pc.push('Door hardware');
      if (has(a.trades, 'Site works and concrete')) ps.push('Rock, poor soil or extra excavation');
      if (has(a.trades, 'Demolition') || a.type === 'Renovation' || a.type === 'Repairs') ps.push('Repairs to hidden damage found after strip-out');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') ps.push('Asbestos testing and removal');
      var ex = ['Any work not listed in this scope'];
      if (!has(a.trades, 'Painting')) ex.push('Painting');
      if (!has(a.trades, 'Electrical')) ex.push('Electrical work');
      if (!has(a.trades, 'Plumbing and gas')) ex.push('Plumbing and gas work');
      return { scope: s.list(), pc: pc, ps: ps, ex: ex };
    },
    flags: function (a) {
      var f = [], t = function (n) { return a['t' + TRADES.indexOf(n)]; }, on = function (n) { return has(a.trades, n); };
      if (on('Demolition') && has(t('Demolition'), 'Remove walls')) f.push('Walls being removed: confirm whether they are load-bearing and whether an engineer is needed.');
      if (on('Demolition') && has(t('Demolition'), 'Remove walls') && !on('Framing and structure')) f.push('Walls are being removed but no framing or structural work is included.');
      if (on('Wet areas') && !on('Plumbing and gas')) f.push('Wet areas are included but no plumbing. Confirm which is right.');
      if (on('Wet areas') && (has(t('Wet areas'), 'Wall tiling') || has(t('Wet areas'), 'Floor tiling')) && !has(t('Wet areas'), 'Waterproofing')) f.push('Wet area tiling is included but waterproofing is not ticked.');
      if (on('Kitchen and joinery') && !on('Electrical')) f.push('Kitchen or joinery work with no electrical. Confirm power for appliances.');
      if (on('Heating and cooling') && !on('Electrical')) f.push('Heating and cooling is included but no electrical. Confirm the power supply.');
      if (['Extension', 'Second storey', 'Granny flat', 'New build'].indexOf(a.type) >= 0 && a.plans !== 'Approved plans') f.push('No approved plans yet: confirm approvals, engineering and energy requirements before pricing.');
      if (a.type === 'Second storey') f.push('Second storey: confirm an engineer has checked the existing structure.');
      if (a.lived === 'Yes') f.push('Home occupied during work: allow for staging, temporary services and extra clean-up.');
      if (a.era === 'Pre-1950' || a.era === '1950 to 1990') f.push(asbestos);
      return f;
    },
    missed: ['Permits, engineering and approval fees', 'Skips, tip fees and site clean', 'Scaffold, access equipment and parking', 'Matching old finishes to new', 'Making good adjoining areas', 'Switchboard, water or sewer capacity', 'Temporary fencing and weather protection', 'Rock, soil and drainage surprises', 'Supervision and warranty insurance']
  };

  /* ───────────── SITE VISIT CHECKLIST ───────────── */
  var checklist = {
    key: 'checklist',
    name: 'Site visit checklist',
    sections: [
      ['Before you go', ['Client name, phone and site address confirmed', 'Client brief and wish list read', 'Plans, photos or old quotes requested', 'Rough budget range discussed', 'All decision makers will be there', 'Tape, laser, torch, ladder and PPE packed']],
      ['Client and brief', ['What they want and why now', 'Must-haves split from nice-to-haves', 'Budget confirmed in person', 'Timeframe and any deadline', 'Living there during the work or moving out', 'What the client will supply themselves', 'Other builders quoting']],
      ['Access and site', ['Parking and delivery access', 'Skip and material storage location', 'Side access width', 'Slope, drainage and soil', 'Neighbours, shared walls or strata rules', 'Pets, alarms and working hours']],
      ['Existing building', ['Age of the home', 'Construction type (brick, frame, slab, stumps)', 'Earlier renovations or unapproved work', 'Cracks, movement or uneven floors', 'Damp, leaks or rot', 'Roof condition and roof space access', 'Subfloor access']],
      ['Services', ['Switchboard age and spare capacity', 'Water pressure and hot water unit', 'Gas supply and meter location', 'Sewer or septic, and inspection points', 'Stormwater discharge point', 'Heating and cooling']],
      ['Wet areas and kitchen', ['Layout staying or changing', 'Floor waste and drain positions', 'Existing waterproofing condition', 'Exhaust fan and rangehood duct path', 'Fixture, tile and appliance selections', 'Benchtop and cabinet access']],
      ['Structure', ['Walls to be removed', 'Load-bearing walls checked', 'Beam sizes or propping needed', 'Engineer required']],
      ['Approvals and hazards', ['Council or private certifier approval needed', 'Overlays such as heritage, bushfire or flood', 'Asbestos risk on older homes', 'Lead paint risk on older homes', 'Powerlines, trees and easements']],
      ['Photos and measurements', ['Every room, all four walls', 'Ceiling heights', 'Room, window and door sizes', 'Switchboard, meters and hot water unit', 'Problem areas close up', 'Outside, all sides and access path']],
      ['Before you leave', ['Read the scope back to the client', 'Exclusions talked through', 'Open questions written down with who is answering', 'Date the client will hear back', 'Next step agreed']]
    ]
  };

  root.SSFree = { TBC: TBC, KEEP: KEEP, open: open, tools: { bathroom: bathroom, kitchen: kitchen, general: general }, checklist: checklist };
})(typeof window === 'undefined' ? globalThis : window);
