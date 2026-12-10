// The story of the Vale: Elder Ysolde's quest line, Wren's shop, villagers'
// chatter, and rekindling the great lanterns.

export const STAGES = ['meet', 'cull', 'report', 'lanterns', 'finale', 'done'];
const CULL = 5;

export function createQuests(game) {
  const s = () => game.state;
  const q = () => s().quest;
  const say = (npc, text, options) => game.hud.dialog(npc ? npc.name : '', text, options);
  const bye = { label: 'Farewell', run: () => game.closeDialog() };
  const setStage = (st) => {
    q().stage = st;
    game.hud.refreshQuest();
    game.save();
  };

  function tracker() {
    const st = STAGES[q().stage];
    const elder = game.npcs.get('elder');
    const p = game.player.pos;
    const dark = game.shrines.filter((x) => !x.lit);
    dark.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    switch (st) {
      case 'meet': return { title: 'A Light in Mossbrook', text: 'Speak with Elder Ysolde by the village well.', target: elder.pos };
      case 'cull': return { title: 'The Gloom at the Gate', text: `Drive back gloomlings beyond the village (${q().kills} of ${CULL}).`, target: null };
      case 'report': return { title: 'The Gloom at the Gate', text: 'Return to Elder Ysolde.', target: elder.pos };
      case 'lanterns': return { title: 'Rekindle the Lanterns', text: `Defeat each Hollow Warden and rekindle its lantern (${s().lit.length} of 3).`, target: dark[0] || null };
      case 'finale': return { title: 'Rekindle the Lanterns', text: 'All three lanterns burn. Return to Elder Ysolde.', target: elder.pos };
      default: return { title: 'The Vale is Bright', text: 'Roam freely. Wren still sells upgrades, and the gloom still stirs at night.', target: null };
    }
  }

  function elder(npc) {
    const st = STAGES[q().stage];
    if (st === 'meet') {
      const help = {
        label: 'How can I help?',
        run: () => say(npc, 'Show me you can hold that blade. Drive back five gloomlings beyond the village banners, then come back to me.', [{
          label: 'I will do it.',
          run: () => {
            q().kills = 0;
            setStage(1);
            game.hud.toast('New quest: The Gloom at the Gate', 'quest');
            game.enemies.seedAround(game.player.pos.x, game.player.pos.z, 4);
            game.closeDialog();
          },
        }]),
      };
      const why = {
        label: 'What has happened to the Vale?',
        run: () => say(npc, 'The three great lanterns went dark at the turn of the season. Without them the gloom seeps out of the hollows, and gloomlings creep closer to our fences every night.', [help]),
      };
      const who = {
        label: 'Who are you?',
        run: () => say(npc, 'Ysolde, keeper of Mossbrook\'s hearth. I tended the great lanterns when my knees still climbed hills.', [why, help]),
      };
      return say(npc, 'Ah, a wanderer with a lantern of their own. The Vale has been waiting for one of you.', [who, why, help]);
    }
    if (st === 'cull') return say(npc, `Five gloomlings, wanderer. They shy from the village light, so look past the banners. (${q().kills} of ${CULL})`, [bye]);
    if (st === 'report') {
      return say(npc, 'You fight like the old lantern-wardens did. Take these coins and tonics, and listen well.', [{
        label: 'I am listening.',
        run: () => {
          s().coins += 30;
          s().potions += 2;
          game.hud.toast('+30 coins, +2 healing tonics', 'loot');
          game.audio.coin();
          say(npc, 'Each great lantern is held by a Hollow Warden, a stone guardian the gloom has hollowed out. One stands on the Ridge to the north, one at the Fen in the west, one on the eastern Shore. Break each warden, then rekindle its flame. The old roads will lead you.', [{
            label: 'I will relight them.',
            run: () => {
              setStage(3);
              // A wanderer may have lit every lantern before being asked to.
              if (s().lit.length >= 3) {
                setStage(4);
                game.hud.toast('All three lanterns already burn. Speak with Elder Ysolde again.', 'quest');
              } else {
                game.hud.toast('New quest: Rekindle the Lanterns', 'quest');
              }
              game.closeDialog();
            },
          }]);
        },
      }]);
    }
    if (st === 'lanterns') return say(npc, `Lanterns rekindled: ${s().lit.length} of 3. A pillar of violet gloom marks each dark lantern, and the old roads lead to all three.`, [bye]);
    if (st === 'finale') {
      return say(npc, 'Look up, wanderer. Three golden beams over the Vale. Mossbrook will sing about this for a hundred winters.', [{
        label: 'The Vale is safe.',
        run: () => {
          s().coins += 150;
          s().potions += 3;
          s().blade = Math.min(5, s().blade + 1);
          game.audio.fanfare();
          setStage(5);
          game.hud.banner('The Vale is bright again', 'Thank you for playing. The island is yours to roam.');
          game.hud.toast('+150 coins, +3 tonics, and your blade glows brighter', 'loot');
          game.closeDialog();
        },
      }]);
    }
    return say(npc, 'The gloom still stirs at night, but it no longer rules it. Rest by our fire whenever you like.', [bye]);
  }

  function shop(npc, line) {
    const st = s();
    const bladeCost = 40 * (st.blade + 1), cloakCost = 35 * (st.cloak + 1);
    const buy = (cost, fn, done) => () => {
      if (st.coins < cost) return shop(npc, 'You are a few coins short, friend.');
      st.coins -= cost;
      fn();
      game.audio.coin();
      game.save();
      return shop(npc, done);
    };
    const opts = [
      { label: 'Healing tonic', cost: 15, run: buy(15, () => st.potions++, 'One tonic, corked tight. Drink it with Q.') },
      st.blade < 5 ? { label: 'Hone your blade (+5 damage)', cost: bladeCost, run: buy(bladeCost, () => st.blade++, 'Sharp enough to split a shadow.') } : null,
      st.cloak < 5 ? { label: 'Weave a sturdier cloak (+20 health)', cost: cloakCost, run: buy(cloakCost, () => { st.cloak++; st.hp += 20; }, 'Wool from the high meadows. Warm and tough.') } : null,
      st.gel > 0 ? { label: `Sell ${st.gel} gloom gel (+${st.gel * 4} coins)`, run: () => { st.coins += st.gel * 4; st.gel = 0; game.audio.coin(); shop(npc, 'Useful stuff, gel. Do not ask what for.'); } } : null,
      { label: 'Leave', run: () => game.closeDialog() },
    ].filter(Boolean);
    say(npc, line || 'Tonics, whetstones and good wool. Coin first, chatter after.', opts);
  }

  const TAM = [
    'Sit a while. Wardens hit hard but slow. When they raise their arms, step back, then strike.',
    'Gloomlings grow bolder after dark. Your lantern helps you see them; it does not scare them.',
    'Lost? Press M for your map. Once the lanterns burn, their golden beams always lead you home.',
    'A rekindled lantern is a safe place to rest. Its light mends wounds.',
  ];
  const PIP = [
    'I am not scared of gloomlings. Much. Okay, a little.',
    'Gran says on clear nights you can see green lights dancing over the Thornspine peaks.',
    'If you find glowing mushrooms, do not eat them. I did once. I could hear colours.',
    'Wren sells tonics. They taste like boots, but they work.',
  ];

  function talk(npc) {
    game.talking = npc;
    if (npc.id === 'elder') return elder(npc);
    if (npc.id === 'merchant') return shop(npc);
    if (npc.id === 'tam') return say(npc, TAM[npc.line++ % TAM.length], [bye]);
    const line = q().stage >= 5 ? 'You did it! The beams are SO bright. I am going to be a lantern-warden too.' : PIP[npc.line++ % PIP.length];
    return say(npc, line, [bye]);
  }

  function shrineLabel(sh) {
    if (sh.lit) return `Rest at the ${sh.def.name}`;
    if (game.enemies.wardenFor(sh.def.id)) return `The ${sh.def.name} is guarded`;
    return `Rekindle the ${sh.def.name}`;
  }

  function shrineAction(sh) {
    const st = s();
    if (sh.lit) {
      st.hp = game.stats().maxHp;
      st.respawn = sh.def.id;
      game.save();
      game.hud.toast('You rest in the lantern\'s light. Health restored.', 'quest');
      return;
    }
    if (game.enemies.wardenFor(sh.def.id)) {
      game.hud.toast('A Hollow Warden guards this lantern. Break it first.', 'warn');
      return;
    }
    sh.setLit(true);
    st.lit.push(sh.def.id);
    st.respawn = sh.def.id;
    st.hp = game.stats().maxHp;
    game.audio.lantern();
    game.hud.banner(`${sh.def.name} rekindled`, `${st.lit.length} of 3 great lanterns burn again.`);
    if (STAGES[q().stage] === 'lanterns' && st.lit.length >= 3) {
      setStage(4);
      game.hud.toast('Return to Elder Ysolde in Mossbrook.', 'quest');
    }
    game.hud.refreshQuest();
    game.save();
  }

  function onKill(e) {
    if (e.type === 'slime' && STAGES[q().stage] === 'cull') {
      q().kills++;
      if (q().kills >= CULL) {
        setStage(2);
        game.hud.toast('The gloom falls back. Return to Elder Ysolde.', 'quest');
      }
      game.hud.refreshQuest();
    }
    if (e.type === 'warden') {
      s().wardens.push(e.shrineId);
      game.hud.toast('The Hollow Warden crumbles. Rekindle the lantern!', 'quest');
      game.save();
    }
  }

  return { tracker, talk, shrineLabel, shrineAction, onKill };
}
