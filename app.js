/**
 * ============================================================================
 * CALCULADORA DE ESTANQUES & CALIBRADOR AOOOG BL FUEL SENSOR
 * Visor 2D CAD y 3D Interactivo, Editable y Preciso con Soporte Multigeometría
 * ============================================================================
 */

(function () {
  'use strict';

  // ESTADO GLOBAL
  const state = {
    viewMode: 'plane-transverse', // 'plane-transverse', 'plane-longitudinal', 'view-3d'
    view3DShading: 'solid', // 'solid' (plástico rotomoldeado real) o 'xray' (rayos x para ver diesel y sonda)
    show3DWireframe: false, // malla técnica desactivada por defecto para acabado realista

    vehicle: {
      client: 'Transportes Vikar S.A.',
      plate: '',
      model: 'Volvo FH 540',
      technician: 'Ing. Calibración',
      date: new Date().toISOString().split('T')[0]
    },

    wizardStep: 1,
    customFileName: '',
    customFileNameEdited: false,
    isDualTank: false,
    activeTank: 1, // 1 = Estanque 1, 2 = Estanque 2

    tank: {
      type: 'rectangular', // 'rectangular' | 'cylinder_horizontal'
      length: 1000,
      width: 600,
      height: 580,
      thickness: 0.0,
      dimType: 'internal', // interna directa

      // Datos del sensor asignado a este estanque
      sensorSn: '',
      freqEmpty: 15000,
      freqFull: 10000,
      cutHeightMm: null,

      // Triangulación inicial (altura antes de retirar + litros retirados)
      triangulation: {
        enabled: false,
        preDrainHeightMm: null,
        drainedLiters: null,
        theoVolAtHeight: null,
        factor: 1.0
      },

      // Radios transversales (W x H)
      r_inf_li: 200,
      r_inf_ld: 200,
      r_sup_li: 200,
      r_sup_ld: 200,

      // Radios longitudinales (L x H)
      r_inf_af: 0,
      r_inf_ap: 0,
      r_sup_af: 0,
      r_sup_ap: 0,

      // Radio aristas verticales / bajadas de esquinas (L x W)
      r_vert: 0,
      r_vert_fi: 0,
      r_vert_fd: 0,
      r_vert_pi: 0,
      r_vert_pd: 0,

      // Recovecos y Muescas Estructurales (Estanques Plásticos)
      hasRecovecos: false,
      texturaLevel: 50, // 10 (Menos) a 90 (Más), 50 = Normal
      recovecoEnabled: true,
      recovecoWidth: 190,
      recovecoHeight: 175,
      recovecoLength: 0,
      recovecoSide: 'bottom_left', // Izq. Chasis (fiel al CAD y foto camión)
      cinchasCount: 2,
      cinchasWidth: 70,
      cinchasDepth: 25,

      // Retroexcavadora con escalón
      stepWidth: 200,
      stepHeight: 250,
      stepSide: 'bottom_right', // bottom_right, bottom_left, top_right

      // Doble estanque independiente
      tank2Length: 850,
      tank2Width: 600,
      tank2Height: 650,

      // Forma D (Volvo / Scania)
      d_r_bottom_front: 250,
      d_r_top_front: 120,
      d_r_back_corners: 40,

      cyl_head: 'flat',

      // Calibración de Campo / Ajuste por Carga Real de Surtidor
      fieldCorrection: {
        enabled: false,
        inputData: null,
        inputLevel: null,
        inputLiters: null,
        factorVol: 1.0,
        factorLevel: 1.0,
        correctedMaxLevel: null,
        correctedMaxVol: null,
        summary: ''
      }
    },

    tank2: {
      type: 'rectangular',
      length: 1000,
      width: 600,
      height: 580,
      thickness: 0.0,
      dimType: 'internal',

      // Datos del sensor 2
      sensorSn: '',
      freqEmpty: 15000,
      freqFull: 10000,
      cutHeightMm: null,

      // Triangulación inicial sensor 2
      triangulation: {
        enabled: false,
        preDrainHeightMm: null,
        drainedLiters: null,
        theoVolAtHeight: null,
        factor: 1.0
      },

      r_inf_li: 200,
      r_inf_ld: 200,
      r_sup_li: 200,
      r_sup_ld: 200,

      r_inf_af: 0,
      r_inf_ap: 0,
      r_sup_af: 0,
      r_sup_ap: 0,

      r_vert: 0,
      r_vert_fi: 0,
      r_vert_fd: 0,
      r_vert_pi: 0,
      r_vert_pd: 0,

      hasRecovecos: false,
      texturaLevel: 50,
      recovecoEnabled: true,
      recovecoWidth: 190,
      recovecoHeight: 175,
      recovecoLength: 0,
      recovecoSide: 'bottom_left',
      cinchasCount: 2,
      cinchasWidth: 70,
      cinchasDepth: 25,

      stepWidth: 200,
      stepHeight: 250,
      stepSide: 'bottom_right',

      d_r_bottom_front: 250,
      d_r_top_front: 120,
      d_r_back_corners: 40,

      cyl_head: 'flat',

      fieldCorrection: {
        enabled: false,
        inputData: null,
        inputLevel: null,
        inputLiters: null,
        factorVol: 1.0,
        factorLevel: 1.0,
        correctedMaxLevel: null,
        correctedMaxVol: null,
        summary: ''
      }
    },

    sensor: {
      dataMin: 0,
      dataMax: 5000,
      freqEmpty: 15000,
      freqFull: 10000,
      bottomDeadZone: 0
    },

    currentLevelMm: 580,
    tableMode: 95, // 95 puntos por defecto
    isImported: false,
    importedRows: [],
    importedTankSignature: null,

    calcCache: {
      effH: 650,
      cumVol: null,
      totalVolume: 0,
      calibrationRows: []
    }
  };

  const PRESETS = {
    excel_original: {
      name: 'Tanque Base Excel (650x600x850 mm - 312L)',
      type: 'rectangular',
      length: 850, width: 600, height: 650, thickness: 2.0, dimType: 'external',
      r_inf_li: 150, r_inf_ld: 150, r_inf_af: 150, r_inf_ap: 150,
      r_sup_li: 50, r_sup_ld: 50, r_sup_af: 50, r_sup_ap: 50,
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    volvo_dshape: {
      name: 'Volvo FH/FM Forma D (710x690x1450 mm - 600L)',
      type: 'd_shape',
      length: 1450, width: 690, height: 710, thickness: 2.5, dimType: 'external',
      d_r_bottom_front: 260, d_r_top_front: 120, d_r_back_corners: 40,
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    scania_r: {
      name: 'Scania R/S (670x700x1200 mm - 500L)',
      type: 'rectangular',
      length: 1200, width: 700, height: 670, thickness: 2.5, dimType: 'external',
      r_inf_li: 180, r_inf_ld: 180, r_inf_af: 180, r_inf_ap: 180,
      r_sup_li: 100, r_sup_ld: 100, r_sup_af: 100, r_sup_ap: 100,
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    mercedes_actros: {
      name: 'Mercedes Actros (650x700x1550 mm - 650L)',
      type: 'rectangular',
      length: 1550, width: 700, height: 650, thickness: 2.5, dimType: 'external',
      r_inf_li: 160, r_inf_ld: 160, r_inf_af: 160, r_inf_ap: 160,
      r_sup_li: 90, r_sup_ld: 90, r_sup_af: 90, r_sup_ap: 90,
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    man_tgx: {
      name: 'MAN TGX (620x690x1300 mm - 510L)',
      type: 'rectangular',
      length: 1300, width: 690, height: 620, thickness: 2.5, dimType: 'external',
      r_inf_li: 140, r_inf_ld: 140, r_inf_af: 140, r_inf_ap: 140,
      r_sup_li: 70, r_sup_ld: 70, r_sup_af: 70, r_sup_ap: 70,
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    cylinder_standard: {
      name: 'Cilíndrico Horizontal (Ø600x1500 mm - 424L)',
      type: 'cylinder_horizontal',
      length: 1500, width: 600, height: 600, cyl_head: 'flat', thickness: 3.0, dimType: 'external',
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    ellipse_standard: {
      name: 'Elíptico Horizontal (600x800x1400 mm - 527L)',
      type: 'elliptical_horizontal',
      length: 1400, width: 800, height: 600, thickness: 2.5, dimType: 'external',
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    step_retro: {
      name: 'Retroexcavadora con Escalón',
      type: 'step_notch',
      length: 1100, width: 650, height: 700, thickness: 3.0, dimType: 'external',
      stepWidth: 220, stepHeight: 280, stepSide: 'bottom_right',
      sensor: { dataMin: 100, dataMax: 4660 }
    },
    double_standard: {
      name: 'Doble Estanque (400L + 400L)',
      type: 'double_tank',
      length: 1000, width: 650, height: 650, thickness: 2.5, dimType: 'external',
      tank2Length: 1000, tank2Width: 650, tank2Height: 650,
      sensor: { dataMin: 100, dataMax: 4660 }
    }
  };

  // ==========================================================================
  // 1. MOTOR MATEMÁTICO DE GEOMETRÍA
  // ==========================================================================

  function getActiveTank() {
    return (state.isDualTank && state.activeTank === 2) ? state.tank2 : state.tank;
  }

  function getEffectiveDimensions(tankConfig) {
    const tCfg = tankConfig || getActiveTank();
    const t = tCfg.dimType === 'external' ? (Number(tCfg.thickness) || 0) : 0;
    let L = Math.max(10, (Number(tCfg.length) || 100) - 2 * t);
    let W = Math.max(10, (Number(tCfg.width) || 100) - 2 * t);
    let H = Math.max(10, (Number(tCfg.height) || 100) - 2 * t);

    if (tCfg.type === 'cylinder_horizontal') {
      W = H;
    }

    return { L, W, H, t };
  }

  function getAreaAtZ(z, eff, tankConfig) {
    const tCfg = tankConfig || getActiveTank();
    const { L, W, H } = eff;
    if (z < 0 || (tCfg.type !== 'double_tank' && z > H)) return 0;

    switch (tCfg.type) {
      case 'rectangular': {
        const t = eff.t || 0;
        // Radios efectivos descontando espesor si la medicion es externa
        const r_inf_li = Math.max(0, Math.min(W / 2, H / 2, (Number(tCfg.r_inf_li) || 0) - t));
        const r_inf_ld = Math.max(0, Math.min(W / 2, H / 2, (Number(tCfg.r_inf_ld) || 0) - t));
        const r_inf_af = Math.max(0, Math.min(L / 2, H / 2, (Number(tCfg.r_inf_af) || 0) - t));
        const r_inf_ap = Math.max(0, Math.min(L / 2, H / 2, (Number(tCfg.r_inf_ap) || 0) - t));

        const r_sup_li = Math.max(0, Math.min(W / 2, H / 2, (Number(tCfg.r_sup_li) || 0) - t));
        const r_sup_ld = Math.max(0, Math.min(W / 2, H / 2, (Number(tCfg.r_sup_ld) || 0) - t));
        const r_sup_af = Math.max(0, Math.min(L / 2, H / 2, (Number(tCfg.r_sup_af) || 0) - t));
        const r_sup_ap = Math.max(0, Math.min(L / 2, H / 2, (Number(tCfg.r_sup_ap) || 0) - t));

        let dx_l = 0;
        if (z < r_inf_li && r_inf_li > 0) {
          dx_l = r_inf_li - Math.sqrt(Math.max(0, r_inf_li * r_inf_li - Math.pow(r_inf_li - z, 2)));
        } else if (z > (H - r_sup_li) && r_sup_li > 0) {
          const dz = z - (H - r_sup_li);
          dx_l = r_sup_li - Math.sqrt(Math.max(0, r_sup_li * r_sup_li - dz * dz));
        }

        let dx_r = 0;
        if (z < r_inf_ld && r_inf_ld > 0) {
          dx_r = r_inf_ld - Math.sqrt(Math.max(0, r_inf_ld * r_inf_ld - Math.pow(r_inf_ld - z, 2)));
        } else if (z > (H - r_sup_ld) && r_sup_ld > 0) {
          const dz = z - (H - r_sup_ld);
          dx_r = r_sup_ld - Math.sqrt(Math.max(0, r_sup_ld * r_sup_ld - dz * dz));
        }

        let dy_f = 0;
        if (z < r_inf_af && r_inf_af > 0) {
          dy_f = r_inf_af - Math.sqrt(Math.max(0, r_inf_af * r_inf_af - Math.pow(r_inf_af - z, 2)));
        } else if (z > (H - r_sup_af) && r_sup_af > 0) {
          const dz = z - (H - r_sup_af);
          dy_f = r_sup_af - Math.sqrt(Math.max(0, r_sup_af * r_sup_af - dz * dz));
        }

        let dy_b = 0;
        if (z < r_inf_ap && r_inf_ap > 0) {
          dy_b = r_inf_ap - Math.sqrt(Math.max(0, r_inf_ap * r_inf_ap - Math.pow(r_inf_ap - z, 2)));
        } else if (z > (H - r_sup_ap) && r_sup_ap > 0) {
          const dz = z - (H - r_sup_ap);
          dy_b = r_sup_ap - Math.sqrt(Math.max(0, r_sup_ap * r_sup_ap - dz * dz));
        }

        const effW = Math.max(0, W - dx_l - dx_r);
        const effL = Math.max(0, L - dy_f - dy_b);
        let area = effW * effL;

        // Radios de las bajadas de esquinas (aristas verticales), acotados al ancho/largo real del corte z
        // para no restar área de esquina mayor que el corte estrecho cerca del piso/techo curvo.
        const rvGlobal = Number(tCfg.r_vert) || 0;
        const maxRv = Math.min(effW / 2, effL / 2);
        const rv_fi = Math.max(0, Math.min(maxRv, (Number(tCfg.r_vert_fi) || rvGlobal) - t));
        const rv_fd = Math.max(0, Math.min(maxRv, (Number(tCfg.r_vert_fd) || rvGlobal) - t));
        const rv_pi = Math.max(0, Math.min(maxRv, (Number(tCfg.r_vert_pi) || rvGlobal) - t));
        const rv_pd = Math.max(0, Math.min(maxRv, (Number(tCfg.r_vert_pd) || rvGlobal) - t));

        const cornerLostVert = (1 - Math.PI / 4) * (rv_fi * rv_fi + rv_fd * rv_fd + rv_pi * rv_pi + rv_pd * rv_pd);
        area = Math.max(0, area - cornerLostVert);

        // Descuento de Texturas, Canales y Chaflán de Chasis (Estanques Plásticos)
        if (tCfg.hasRecovecos && area > 0) {
          const depthScale = (Number(tCfg.texturaLevel) || 50) / 50;
          const baseSliceArea = area;

          // 1. Canales de las 2 cinchas / zunchos (hundidos en la pared)
          const cinchasW = Math.min(70, effL * 0.15);
          const cinchasD = Math.min(effW * 0.15, (Number(tCfg.cinchasDepth) || 22) * depthScale);
          const cinchasLoss = 2 * cinchasW * (2 * cinchasD);
          area = Math.max(baseSliceArea * 0.15, area - cinchasLoss);

          // 2. Nicho empotrado de la boca de llenado (cerca del techo)
          if (z > (H - 85)) {
            const neckAreaLoss = Math.min(effL * 0.25, 180) * Math.min(effW * 0.15, 26 * depthScale);
            area = Math.max(baseSliceArea * 0.15, area - neckAreaLoss);
          }

          // 3. Nervadura perimetral de refuerzo de rotomoldeo (a media altura)
          if (Math.abs(z - H / 2) < 45) {
            const ribAreaLoss = 2 * Math.min(effW * 0.08, 9 * depthScale) * effL;
            area = Math.max(baseSliceArea * 0.15, area - ribAreaLoss);
          }

          // 4. Chaflán / Bisel Inferior de Chasis (Corte en diagonal para despeje de larguero de camión)
          if (tCfg.recovecoEnabled !== false) {
            const recW = Math.min(effW * 0.75, Math.max(0, Number(tCfg.recovecoWidth) || 0));
            const recH = Math.min(H * 0.85, Math.max(0, Number(tCfg.recovecoHeight) || 0));
            if (recW > 0 && recH > 0 && z < recH) {
              const u = z / recH;
              const stepW = Math.round(recW * 0.22);
              const cutW = recW * (1 - u) + stepW * u;
              area = Math.max(baseSliceArea * 0.15, area - cutW * effL);
            }
          }
        }

        return area;
      }

      case 'step_notch': {
        const sw = Math.min(W * 0.9, Number(tCfg.stepWidth) || 0);
        const sh = Math.min(H * 0.9, Number(tCfg.stepHeight) || 0);
        let effW = W;
        if (tCfg.stepSide === 'bottom_right' || tCfg.stepSide === 'bottom_left') {
          if (z < sh) {
            effW = Math.max(0, W - sw);
          } else {
            effW = W;
          }
        } else if (tCfg.stepSide === 'top_right') {
          if (z > (H - sh)) {
            effW = Math.max(0, W - sw);
          } else {
            effW = W;
          }
        }
        return effW * L;
      }

      case 'double_tank': {
        const t = tCfg.dimType === 'external' ? (Number(tCfg.thickness) || 0) : 0;
        const L2 = Math.max(10, (Number(tCfg.tank2Length) || L) - 2 * t);
        const W2 = Math.max(10, (Number(tCfg.tank2Width) || W) - 2 * t);
        const H2 = Math.max(10, (Number(tCfg.tank2Height) || H) - 2 * t);

        const area1 = (z <= H) ? (W * L) : 0;
        const area2 = (z <= H2) ? (W2 * L2) : 0;
        return area1 + area2;
      }

      case 'cylinder_horizontal': {
        const R = H / 2;
        const dist = Math.abs(R - z);
        if (dist >= R) return 0;
        const chordW = 2 * Math.sqrt(Math.max(0, R * R - dist * dist));
        let area = chordW * L;
        if (tCfg.cyl_head === 'hemispherical') {
          const r_slice = Math.sqrt(Math.max(0, R * R - dist * dist));
          area += Math.PI * r_slice * r_slice;
        }
        return area;
      }

      case 'elliptical_horizontal': {
        const a = W / 2;
        const b = H / 2;
        const dist = Math.abs(b - z);
        if (dist >= b) return 0;
        const chordW = 2 * a * Math.sqrt(Math.max(0, 1 - Math.pow(dist / b, 2)));
        return chordW * L;
      }

      case 'd_shape': {
        const r_bf = Math.min(W * 0.8, H * 0.8, Number(tCfg.d_r_bottom_front) || 200);
        const r_tf = Math.min(W * 0.8, H * 0.8, Number(tCfg.d_r_top_front) || 100);
        const r_back = Math.min(W * 0.2, H * 0.2, Number(tCfg.d_r_back_corners) || 40);

        let dx_front = 0;
        if (z < r_bf && r_bf > 0) {
          dx_front = r_bf - Math.sqrt(Math.max(0, r_bf * r_bf - Math.pow(r_bf - z, 2)));
        } else if (z > (H - r_tf) && r_tf > 0) {
          const dz = z - (H - r_tf);
          dx_front = r_tf - Math.sqrt(Math.max(0, r_tf * r_tf - dz * dz));
        }

        let dx_back = 0;
        if (z < r_back && r_back > 0) {
          dx_back = r_back - Math.sqrt(Math.max(0, r_back * r_back - Math.pow(r_back - z, 2)));
        } else if (z > (H - r_back) && r_back > 0) {
          const dz = z - (H - r_back);
          dx_back = r_back - Math.sqrt(Math.max(0, r_back * r_back - dz * dz));
        }

        const effW = Math.max(0, W - dx_front - dx_back);
        return effW * L;
      }

      default:
        return W * L;
    }
  }

  function getRawVolumeAtHeight(h, cum, H) {
    if (!cum || H <= 0) return 0;
    const clamped = Math.max(0, Math.min(H, h));
    const low = Math.floor(clamped);
    const high = Math.min(H, Math.ceil(clamped));
    if (low === high) return cum[low];
    const frac = clamped - low;
    return cum[low] + frac * (cum[high] - cum[low]);
  }

  function computeStrappingForConfig(tCfg) {
    const eff = getEffectiveDimensions(tCfg);
    let maxH = eff.H;
    if (tCfg.type === 'double_tank') {
      const t = tCfg.dimType === 'external' ? (Number(tCfg.thickness) || 0) : 0;
      const H2 = Math.max(10, (Number(tCfg.tank2Height) || eff.H) - 2 * t);
      maxH = Math.max(eff.H, H2);
    }

    const tankH = Math.round(maxH);
    const cumVol = new Float64Array(tankH + 1);
    cumVol[0] = 0;

    for (let z = 1; z <= tankH; z++) {
      const midZ = z - 0.5;
      const area = getAreaAtZ(midZ, eff, tCfg);
      cumVol[z] = cumVol[z - 1] + (area / 1000000); // mm³ -> Litros
    }

    // Altura efectiva del sensor cortado (si el técnico ingresó el corte de la varilla)
    const cutRaw = Number(tCfg && tCfg.cutHeightMm) || 0;
    const cutH = (cutRaw > 0) ? Math.max(10, Math.round(cutRaw)) : tankH;
    const sampleMaxH = Math.min(tankH, cutH);

    // Triangulación inicial (altura en mm antes de retirar combustible + litros retirados)
    let triFactor = 1.0;
    const tri = tCfg && tCfg.triangulation;
    if (tri && tri.enabled && Number(tri.preDrainHeightMm) > 0 && Number(tri.drainedLiters) > 0) {
      const preH = Math.min(tankH, Number(tri.preDrainHeightMm));
      const theoAtPre = getRawVolumeAtHeight(preH, cumVol, tankH);
      if (theoAtPre > 0) {
        triFactor = Number(tri.drainedLiters) / theoAtPre;
        tri.theoVolAtHeight = Number(theoAtPre.toFixed(2));
        tri.factor = triFactor;
      }
    }

    const theoVolumeAtCut = Number(getRawVolumeAtHeight(sampleMaxH, cumVol, tankH).toFixed(1));
    const baseVolumeAtCut = Number((getRawVolumeAtHeight(sampleMaxH, cumVol, tankH) * triFactor).toFixed(1));

    // Recalibración posterior (si después de llenar en surtidor no coincide)
    const isFieldCorr = Boolean(tCfg && tCfg.fieldCorrection && tCfg.fieldCorrection.enabled);
    const fieldFactorVol = isFieldCorr ? (Number(tCfg.fieldCorrection.factorVol) || 1.0) : 1.0;
    const finalFactorVol = triFactor * fieldFactorVol;
    const finalH = isFieldCorr ? (Number(tCfg.fieldCorrection.correctedMaxLevel) || cutH) : cutH;
    const finalVol = isFieldCorr
      ? (Number(tCfg.fieldCorrection.correctedMaxVol) || Number((getRawVolumeAtHeight(sampleMaxH, cumVol, tankH) * finalFactorVol).toFixed(1)))
      : baseVolumeAtCut;

    const calibrationRows = buildCalibrationRowsForTank(cumVol, tankH, finalVol, state.tableMode || 95, tCfg, {
      cutH,
      finalH,
      finalFactorVol
    });

    return {
      eff,
      H: finalH,
      cutH,
      theoH: tankH,
      cumVol,
      triFactor,
      finalFactorVol,
      totalVolume: finalVol,
      baseVolume: baseVolumeAtCut,
      theoTotalVolume: theoVolumeAtCut,
      calibrationRows
    };
  }

  function computeStrappingTable() {
    const calc1 = computeStrappingForConfig(state.tank);
    state.calcCache.tank1 = calc1;

    if (state.isDualTank) {
      const calc2 = computeStrappingForConfig(state.tank2);
      state.calcCache.tank2 = calc2;
      state.calcCache.totalVolumeCombined = Number((calc1.totalVolume + calc2.totalVolume).toFixed(1));
    } else {
      state.calcCache.tank2 = null;
      state.calcCache.totalVolumeCombined = calc1.totalVolume;
    }

    const activeCalc = (state.isDualTank && state.activeTank === 2) ? state.calcCache.tank2 : state.calcCache.tank1;
    state.calcCache.effH = activeCalc.H;
    state.calcCache.cumVol = activeCalc.cumVol;
    state.calcCache.totalVolume = activeCalc.totalVolume;
    state.calcCache.calibrationRows = activeCalc.calibrationRows;

    const slider = document.getElementById('levelSlider');
    const numInput = document.getElementById('levelNumberInput');
    if (slider) slider.max = activeCalc.H;
    if (numInput) numInput.max = activeCalc.H;
    if (state.currentLevelMm > activeCalc.H) {
      state.currentLevelMm = activeCalc.H;
      if (slider) slider.value = activeCalc.H;
      if (numInput) numInput.value = activeCalc.H;
    }
  }

  function getVolumeAtHeight(h, cum = state.calcCache.cumVol, H = state.calcCache.effH) {
    if (!cum || H <= 0) return 0;

    const activeCalc = (state.isDualTank && state.activeTank === 2 && state.calcCache.tank2)
      ? state.calcCache.tank2
      : state.calcCache.tank1;

    if (activeCalc && cum === activeCalc.cumVol) {
      const finalH = activeCalc.H || H;
      const cutH = activeCalc.cutH || finalH;
      const tankH = activeCalc.theoH || finalH;
      const factor = activeCalc.finalFactorVol != null ? activeCalc.finalFactorVol : 1.0;
      const frac = finalH > 0 ? Math.max(0, Math.min(1, h / finalH)) : 0;
      const sampleH = Math.min(tankH, frac * cutH);
      return getRawVolumeAtHeight(sampleH, cum, tankH) * factor;
    }

    const clamped = Math.max(0, Math.min(H, h));
    const low = Math.floor(clamped);
    const high = Math.min(H, Math.ceil(clamped));
    if (low === high) return cum[low];

    const frac = clamped - low;
    return cum[low] + frac * (cum[high] - cum[low]);
  }

  function buildCalibrationRowsForTank(cumVol, tankH, totalVolume, targetCount = state.tableMode || 95, tCfg = null, opts = null) {
    const dataMin = Number(state.sensor.dataMin != null ? state.sensor.dataMin : 0);
    const dataMax = Number(state.sensor.dataMax != null ? state.sensor.dataMax : 5000);
    const freqEmpty = (tCfg && tCfg.freqEmpty != null) ? Number(tCfg.freqEmpty) : Number(state.sensor.freqEmpty != null ? state.sensor.freqEmpty : 15000);
    const freqFull = (tCfg && tCfg.freqFull != null) ? Number(tCfg.freqFull) : Number(state.sensor.freqFull != null ? state.sensor.freqFull : 10000);

    const cutH = (opts && opts.cutH) ? opts.cutH : tankH;
    const finalH = (opts && opts.finalH) ? opts.finalH : tankH;
    const finalFactorVol = (opts && opts.finalFactorVol != null) ? opts.finalFactorVol : 1.0;
    const V_total = totalVolume;
    const rows = [];

    // EXACTAMENTE 95 PUNTOS DE AFORO (Puntos 1 al 95)
    for (let i = 0; i < 95; i++) {
      const frac = i / 94; // 0 en vacío, 1.0 en lleno
      const estLevel = Math.round(frac * finalH);
      const sampleH = Math.min(tankH, frac * cutH);
      const rawVol = getRawVolumeAtHeight(sampleH, cumVol, tankH);
      const estVol = (i === 94) ? V_total : Number((rawVol * finalFactorVol).toFixed(1));
      const estData = Math.round(dataMin + frac * (dataMax - dataMin));

      // Curva capacitiva real: 1/f = 1/f_empty + frac * (1/f_full - 1/f_empty)
      let estFreq;
      if (freqEmpty > 0 && freqFull > 0) {
        const inv = (1 / freqEmpty) + frac * ((1 / freqFull) - (1 / freqEmpty));
        estFreq = inv > 0 ? Math.round(1 / inv) : Math.round(freqEmpty + frac * (freqFull - freqEmpty));
      } else {
        estFreq = Math.round(freqEmpty + frac * (freqFull - freqEmpty));
      }

      const excelRow = i + 2; // Fila en Excel
      let dataFormula = `${estData}`;
      let levelFormula = `${estLevel}`;
      if (i === 0) {
        dataFormula = `${dataMin}`;
        levelFormula = '0';
      } else if (i === 94) {
        dataFormula = `${dataMax}`;
        levelFormula = `${estLevel}`;
      } else {
        dataFormula = `ROUND($A$2 + (${excelRow}-2)*($A$96-$A$2)/94, 0)`;
        levelFormula = `ROUND((${excelRow}-2)*$B$96/94, 0)`;
      }

      rows.push({
        rowNum: i + 1,
        slot: i,
        dataVal: estData,
        dataFormula: dataFormula,
        freqVal: estFreq,
        levelVal: estLevel,
        levelFormula: levelFormula,
        volumeVal: estVol,
        pct: V_total > 0 ? Number(((estVol / V_total) * 100).toFixed(1)) : 0,
        data: estData,
        level: estLevel,
        volume: estVol
      });
    }

    // Garantizar monotonicidad estricta requerida por AoooG Fuel Master:
    // Data[i] > Data[i-1] (0..5000), Level[i] > Level[i-1], Volume[i] > Volume[i-1] (paso >= 0.1 L).
    // En estanques cilíndricos/ovalados los últimos puntos (filas 94-96) pueden redondear al mismo
    // volumen a 1 decimal (ej. 389.2, 389.2, 389.2), lo que Fuel Master rechaza.
    if (rows.length >= 2) {
      const n = rows.length;

      // 1. Data estrictamente creciente dentro de [0, 5000]
      rows[0].dataVal = Math.max(0, Math.min(5000 - (n - 1), Math.round(Number(rows[0].dataVal) || 0)));
      for (let i = 1; i < n; i++) {
        const minAllowed = rows[i - 1].dataVal + 1;
        const maxAllowed = 5000 - (n - 1 - i);
        rows[i].dataVal = Math.max(minAllowed, Math.min(maxAllowed, Math.round(Number(rows[i].dataVal) || 0)));
      }

      // 2. Level estrictamente creciente
      rows[0].levelVal = Math.max(0, Math.round(Number(rows[0].levelVal) || 0));
      for (let i = 1; i < n; i++) {
        rows[i].levelVal = Math.max(rows[i - 1].levelVal + 1, Math.round(Number(rows[i].levelVal) || 0));
      }

      // 3. Volume estrictamente creciente a 0.1 L (preservando 0.0 al inicio y V_total exacto al final)
      const vols = rows.map(r => Math.max(0, Math.round((Number(r.volumeVal) || 0) * 10))); // décimas de litro
      vols[0] = 0;
      vols[n - 1] = Math.max(n - 1, Math.round((Number(V_total) || 0) * 10));
      // Pasada hacia atrás: evita empates en el tope del estanque (filas 94, 95, 96)
      for (let i = n - 2; i >= 1; i--) {
        if (vols[i] >= vols[i + 1]) {
          vols[i] = vols[i + 1] - 1;
        }
      }
      // Pasada hacia adelante: evita empates en la base (filas 2, 3)
      for (let i = 1; i < n; i++) {
        if (vols[i] <= vols[i - 1]) {
          vols[i] = vols[i - 1] + 1;
        }
      }

      for (let i = 0; i < n; i++) {
        const vFixed = Number((vols[i] / 10).toFixed(1));
        rows[i].volumeVal = vFixed;
        rows[i].data = rows[i].dataVal;
        rows[i].level = rows[i].levelVal;
        rows[i].volume = vFixed;
        rows[i].pct = V_total > 0 ? Number(((vFixed / V_total) * 100).toFixed(1)) : 0;
      }
    }

    return rows;
  }

  function computeCalibrationRows() {
    return state.calcCache.calibrationRows || [];
  }

  // ==========================================================================
  // 2. MOTOR DE VISUALIZACIÓN CAD INTEGRADO: CORTE 2D Y MODELO 3D ISOMÉTRICO
  // ==========================================================================

  let cadCanvas = null;
  let cadCtx = null;
  let activeDrag = null;
  let hoverTarget = null;
  let currentBounds = { ox: 0, oy: 0, dw: 0, dh: 0, scale: 1 };

  // Parámetros de cámara 3D para el motor isométrico / axonométrico en Canvas
  let isoAngleY = 0.65; // Rotación horizontal (azimut) ~37°
  let isoAngleX = 0.42; // Inclinación vertical (elevación) ~24°
  let isOrbitingIso = false;
  let prevIsoMouseX = 0, prevIsoMouseY = 0;

  function initCadCanvas() {
    cadCanvas = document.getElementById('cadCanvas');
    if (!cadCanvas) return;
    cadCtx = cadCanvas.getContext('2d');
    resizeCadCanvas();

    window.addEventListener('resize', () => {
      resizeCadCanvas();
      renderCad();
    });

    cadCanvas.addEventListener('mousedown', handleCadMouseDown);
    window.addEventListener('mousemove', handleCadMouseMove);
    window.addEventListener('mouseup', handleCadMouseUp);

    cadCanvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        handleCadMouseDown({ clientX: touch.clientX, clientY: touch.clientY, preventDefault: () => e.preventDefault() });
      }
    });

    window.addEventListener('touchmove', (e) => {
      if (activeDrag && e.touches.length === 1) {
        const touch = e.touches[0];
        handleCadMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
      }
    });

    window.addEventListener('touchend', handleCadMouseUp);
  }

  function resizeCadCanvas() {
    if (!cadCanvas) return;
    const rect = cadCanvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (rect.width > 0) {
      cadCanvas.width = rect.width * dpr;
      cadCanvas.height = 420 * dpr;
    }
  }

  function getActivePlaneConfig() {
    const isTransverse = state.viewMode === 'plane-transverse';

    if (state.isDualTank) {
      const eff1 = getEffectiveDimensions(state.tank);
      const eff2 = getEffectiveDimensions(state.tank2);
      let spanX = isTransverse ? (eff1.W + eff2.W + 140) : Math.max(eff1.L, eff2.L);
      let spanY = Math.max(eff1.H, eff2.H);
      const activeCfg = getActiveTank();
      const activeEff = getEffectiveDimensions(activeCfg);
      const labelX = isTransverse 
        ? `T1: W=${Math.round(eff1.W)} | T2: W=${Math.round(eff2.W)} mm` 
        : `L = ${Math.round(activeEff.L)} mm`;
      const labelY = `H = ${Math.round(activeEff.H)} mm`;

      let corners = [];
      if (activeCfg.type === 'rectangular') {
        corners = isTransverse ? [
          { id: 'r_inf_li', name: 'Piso Izq', xCorner: 0, yCorner: 1, val: Number(activeCfg.r_inf_li) || 0 },
          { id: 'r_inf_ld', name: 'Piso Der', xCorner: 1, yCorner: 1, val: Number(activeCfg.r_inf_ld) || 0 },
          { id: 'r_sup_li', name: 'Techo Izq', xCorner: 0, yCorner: 0, val: Number(activeCfg.r_sup_li) || 0 },
          { id: 'r_sup_ld', name: 'Techo Der', xCorner: 1, yCorner: 0, val: Number(activeCfg.r_sup_ld) || 0 }
        ] : [
          { id: 'r_inf_af', name: 'Piso Front', xCorner: 0, yCorner: 1, val: Number(activeCfg.r_inf_af) || 0 },
          { id: 'r_inf_ap', name: 'Piso Post',  xCorner: 1, yCorner: 1, val: Number(activeCfg.r_inf_ap) || 0 },
          { id: 'r_sup_af', name: 'Techo Front', xCorner: 0, yCorner: 0, val: Number(activeCfg.r_sup_af) || 0 },
          { id: 'r_sup_ap', name: 'Techo Post',  xCorner: 1, yCorner: 0, val: Number(activeCfg.r_sup_ap) || 0 }
        ];
      }
      return { spanX, spanY, labelX, labelY, corners, isTransverse };
    }

    const eff = getEffectiveDimensions();
    let spanX = isTransverse ? eff.W : eff.L;
    let spanY = eff.H;

    if (state.tank.type === 'double_tank') {
      const t = state.tank.dimType === 'external' ? (Number(state.tank.thickness) || 0) : 0;
      const L2 = Math.max(10, (Number(state.tank.tank2Length) || eff.L) - 2 * t);
      const W2 = Math.max(10, (Number(state.tank.tank2Width) || eff.W) - 2 * t);
      const H2 = Math.max(10, (Number(state.tank.tank2Height) || eff.H) - 2 * t);
      if (isTransverse) {
        spanX = eff.W + W2 + 100;
      } else {
        spanX = Math.max(eff.L, L2);
      }
      spanY = Math.max(eff.H, H2);
    }

    const labelX = isTransverse ? `W = ${Math.round(eff.W)} mm` : `L = ${Math.round(eff.L)} mm`;
    const labelY = `H = ${Math.round(eff.H)} mm`;

    let corners = [];
    const activeCfg = getActiveTank();
    if (activeCfg.type === 'rectangular') {
      corners = isTransverse ? [
        { id: 'r_inf_li', name: 'Piso Izq', xCorner: 0, yCorner: 1, val: Number(activeCfg.r_inf_li) || 0 },
        { id: 'r_inf_ld', name: 'Piso Der', xCorner: 1, yCorner: 1, val: Number(activeCfg.r_inf_ld) || 0 },
        { id: 'r_sup_li', name: 'Techo Izq', xCorner: 0, yCorner: 0, val: Number(activeCfg.r_sup_li) || 0 },
        { id: 'r_sup_ld', name: 'Techo Der', xCorner: 1, yCorner: 0, val: Number(activeCfg.r_sup_ld) || 0 }
      ] : [
        { id: 'r_inf_af', name: 'Piso Front', xCorner: 0, yCorner: 1, val: Number(activeCfg.r_inf_af) || 0 },
        { id: 'r_inf_ap', name: 'Piso Post',  xCorner: 1, yCorner: 1, val: Number(activeCfg.r_inf_ap) || 0 },
        { id: 'r_sup_af', name: 'Techo Front', xCorner: 0, yCorner: 0, val: Number(activeCfg.r_sup_af) || 0 },
        { id: 'r_sup_ap', name: 'Techo Post',  xCorner: 1, yCorner: 0, val: Number(activeCfg.r_sup_ap) || 0 }
      ];
    } else if (activeCfg.type === 'd_shape' && isTransverse) {
      corners = [
        { id: 'd_r_bottom_front', name: 'Frente Inf', xCorner: 1, yCorner: 1, val: Number(activeCfg.d_r_bottom_front) || 250 },
        { id: 'd_r_top_front',    name: 'Frente Sup', xCorner: 1, yCorner: 0, val: Number(activeCfg.d_r_top_front) || 120 },
        { id: 'd_r_back_corners', name: 'Dorso Inf',  xCorner: 0, yCorner: 1, val: Number(activeCfg.d_r_back_corners) || 40 },
        { id: 'd_r_back_corners', name: 'Dorso Sup',  xCorner: 0, yCorner: 0, val: Number(activeCfg.d_r_back_corners) || 40 }
      ];
    }

    return { spanX, spanY, labelX, labelY, corners, isTransverse };
  }

  function drawSingleTankProfile(ctx, tCfg, eff, ox, oy, dw, dh, scale, isTransverse) {
    if (tCfg.type === 'cylinder_horizontal') {
      if (isTransverse) {
        const radius = Math.min(dw, dh) / 2;
        ctx.arc(ox + dw / 2, oy - dh / 2, radius, 0, Math.PI * 2);
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    } else {
      const r_li = (Number(tCfg.r_inf_li) || 0) * scale;
      const r_ld = (Number(tCfg.r_inf_ld) || 0) * scale;
      const r_sli = (Number(tCfg.r_sup_li) || 0) * scale;
      const r_sld = (Number(tCfg.r_sup_ld) || 0) * scale;

      ctx.moveTo(ox + r_li, oy);
      ctx.lineTo(ox + dw - r_ld, oy);
      ctx.arcTo(ox + dw, oy, ox + dw, oy - r_ld, r_ld);
      ctx.lineTo(ox + dw, oy - dh + r_sld);
      ctx.arcTo(ox + dw, oy - dh, ox + dw - r_sld, oy - dh, r_sld);
      ctx.lineTo(ox + r_sli, oy - dh);
      ctx.arcTo(ox, oy - dh, ox, oy - dh + r_sli, r_sli);
      ctx.lineTo(ox, oy - r_li);
      ctx.arcTo(ox, oy, ox + r_li, oy, r_li);
      ctx.closePath();
    }
  }

  // ==========================================================================
  // RENDERIZADO PRINCIPAL
  // ==========================================================================

  function renderCad() {
    if (!cadCtx || !cadCanvas) return;

    if (state.viewMode === 'view-3d') {
      render3DIsoView();
    } else {
      render2DPlaneView();
    }
  }

  // ==========================================================================
  // RENDERIZADO VISTA 2D (CORTES TRANSVERSAL Y LONGITUDINAL)
  // ==========================================================================

  function render2DPlaneView() {
    const ctx = cadCtx;
    const w = cadCanvas.width;
    const h = cadCanvas.height;
    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Fondo blanco limpio corporativo
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Cuadrícula sutil
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    const grid = 24 * dpr;
    for (let x = 0; x < w; x += grid) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += grid) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const { spanX, spanY, labelX, labelY, corners, isTransverse } = getActivePlaneConfig();

    const margin = 60 * dpr;
    const availW = w - margin * 2;
    const availH = h - margin * 2;
    const scale = Math.min(availW / spanX, availH / spanY) * 0.88;

    const dw = spanX * scale;
    const dh = spanY * scale;
    const ox = (w - dw) / 2;
    const oy = (h + dh) / 2;

    currentBounds = { ox, oy, dw, dh, scale };

    if (state.isDualTank && isTransverse) {
      const eff1 = getEffectiveDimensions(state.tank);
      const eff2 = getEffectiveDimensions(state.tank2);
      const gap = 140 * scale;
      const w1 = eff1.W * scale;
      const h1 = eff1.H * scale;
      const w2 = eff2.W * scale;
      const h2 = eff2.H * scale;

      const x1 = ox;
      const y1 = oy;
      const x2 = ox + w1 + gap;
      const y2 = oy;

      const lvl1 = state.currentLevelMm1 != null ? state.currentLevelMm1 : state.currentLevelMm;
      const lvl2 = state.currentLevelMm2 != null ? state.currentLevelMm2 : state.currentLevelMm;

      // --- DIBUJO ESTANQUE 1 ---
      ctx.save();
      ctx.beginPath();
      drawSingleTankProfile(ctx, state.tank, eff1, x1, y1, w1, h1, scale, true);
      ctx.strokeStyle = state.activeTank === 1 ? '#0284c7' : '#94a3b8';
      ctx.lineWidth = (state.activeTank === 1 ? 2.6 : 1.8) * dpr;
      ctx.stroke();

      ctx.save();
      ctx.clip();
      const lH1 = Math.min(h1, lvl1 * scale);
      const lTopY1 = y1 - lH1;
      ctx.fillStyle = 'rgba(217, 119, 6, 0.24)';
      ctx.fillRect(x1 - 20, lTopY1, w1 + 40, lH1 + 20);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(x1 - 20, lTopY1);
      ctx.lineTo(x1 + w1 + 20, lTopY1);
      ctx.stroke();
      ctx.restore();

      const probe1X = x1 + w1 * 0.5;
      const probe1Top = y1 - h1 - 16 * dpr;
      const dead1 = (Number(state.sensor.bottomDeadZone) || 15) * scale;
      ctx.fillStyle = '#0b1329';
      ctx.fillRect(probe1X - 10 * dpr, probe1Top, 20 * dpr, 14 * dpr);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(probe1X, probe1Top + 14 * dpr);
      ctx.lineTo(probe1X, y1 - dead1);
      ctx.stroke();

      const v1Current = state.calcCache.tank1 ? getVolumeAtHeight(lvl1, state.calcCache.tank1.cumVol, eff1.H) : 0;
      ctx.fillStyle = state.activeTank === 1 ? '#0284c7' : '#475569';
      ctx.font = `bold ${10.5 * dpr}px sans-serif`;
      ctx.fillText(`ESTANQUE 1 (SENSOR 1)${state.activeTank === 1 ? ' ★ ACTIVO' : ''}`, x1, y1 - h1 - 24 * dpr);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x1, y1 + 6 * dpr, 92 * dpr, 20 * dpr);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${10 * dpr}px sans-serif`;
      ctx.fillText(`${lvl1} mm • ${v1Current.toFixed(0)}L`, x1 + 6 * dpr, y1 + 20 * dpr);

      // --- DIBUJO ESTANQUE 2 ---
      ctx.save();
      ctx.beginPath();
      drawSingleTankProfile(ctx, state.tank2, eff2, x2, y2, w2, h2, scale, true);
      ctx.strokeStyle = state.activeTank === 2 ? '#0284c7' : '#94a3b8';
      ctx.lineWidth = (state.activeTank === 2 ? 2.6 : 1.8) * dpr;
      ctx.stroke();

      ctx.save();
      ctx.clip();
      const lH2 = Math.min(h2, lvl2 * scale);
      const lTopY2 = y2 - lH2;
      ctx.fillStyle = 'rgba(217, 119, 6, 0.24)';
      ctx.fillRect(x2 - 20, lTopY2, w2 + 40, lH2 + 20);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(x2 - 20, lTopY2);
      ctx.lineTo(x2 + w2 + 20, lTopY2);
      ctx.stroke();
      ctx.restore();

      const probe2X = x2 + w2 * 0.5;
      const probe2Top = y2 - h2 - 16 * dpr;
      const dead2 = (Number(state.sensor.bottomDeadZone) || 15) * scale;
      ctx.fillStyle = '#0b1329';
      ctx.fillRect(probe2X - 10 * dpr, probe2Top, 20 * dpr, 14 * dpr);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(probe2X, probe2Top + 14 * dpr);
      ctx.lineTo(probe2X, y2 - dead2);
      ctx.stroke();

      const v2Current = state.calcCache.tank2 ? getVolumeAtHeight(lvl2, state.calcCache.tank2.cumVol, eff2.H) : 0;
      ctx.fillStyle = state.activeTank === 2 ? '#0284c7' : '#475569';
      ctx.font = `bold ${10.5 * dpr}px sans-serif`;
      ctx.fillText(`ESTANQUE 2 (SENSOR 2)${state.activeTank === 2 ? ' ★ ACTIVO' : ''}`, x2, y2 - h2 - 24 * dpr);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x2, y2 + 6 * dpr, 92 * dpr, 20 * dpr);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${10 * dpr}px sans-serif`;
      ctx.fillText(`${lvl2} mm • ${v2Current.toFixed(0)}L`, x2 + 6 * dpr, y2 + 20 * dpr);

      // Cota general inferior
      ctx.fillStyle = '#64748b';
      ctx.font = `800 ${11 * dpr}px sans-serif`;
      ctx.fillText(`Camión Doble Estanque: W1=${Math.round(eff1.W)}mm (H1=${Math.round(eff1.H)}) | W2=${Math.round(eff2.W)}mm (H2=${Math.round(eff2.H)})`, ox, oy + 42 * dpr);

      ctx.restore();
      return;
    }

    // DIBUJAR PERFIL Y LLENADO EXACTO
    ctx.save();
    ctx.beginPath();
    drawCadProfile(ctx, ox, oy, dw, dh, scale, corners, isTransverse);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2 * dpr;
    ctx.stroke();

    // Clip con la silueta real para llenado milimétrico de combustible
    ctx.clip();

    const curLevel = state.currentLevelMm;
    const liquidH = Math.min(dh, curLevel * scale);
    const liquidTopY = oy - liquidH;

    // Relleno diésel ámbar suave
    ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
    ctx.fillRect(ox - 40, liquidTopY, dw + 80, liquidH + 40);

    // Línea de superficie de combustible
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.moveTo(ox - 40, liquidTopY);
    ctx.lineTo(ox + dw + 40, liquidTopY);
    ctx.stroke();

    ctx.restore();

    // Línea indicadora exterior y badge de nivel
    ctx.save();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(ox, liquidTopY);
    ctx.lineTo(ox + dw, liquidTopY);
    ctx.stroke();

    const isLevelHover = hoverTarget && hoverTarget.type === 'level';
    ctx.fillStyle = isLevelHover ? '#0f172a' : '#b45309';
    ctx.fillRect(ox + dw + 8 * dpr, liquidTopY - 11 * dpr, 94 * dpr, 22 * dpr);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${10.5 * dpr}px sans-serif`;
    ctx.fillText(`${curLevel} mm • ${getVolumeAtHeight(curLevel).toFixed(0)}L`, ox + dw + 12 * dpr, liquidTopY + 4 * dpr);

    // Dibujo de la sonda / varilla
    const probeX = ox + (state.tank.type === 'double_tank' ? dw * 0.25 : dw * 0.5);
    const probeTopY = oy - dh - 18 * dpr;
    const deadZone = (Number(state.sensor.bottomDeadZone) || 15) * scale;
    const probeBottomY = oy - deadZone;

    ctx.fillStyle = '#0b1329';
    ctx.fillRect(probeX - 12 * dpr, probeTopY, 24 * dpr, 16 * dpr);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(probeX, probeTopY + 16 * dpr);
    ctx.lineTo(probeX, probeBottomY);
    ctx.stroke();

    // Zona muerta inferior
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([3 * dpr, 3 * dpr]);
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(ox, probeBottomY);
    ctx.lineTo(ox + dw, probeBottomY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cotas de dimensión
    ctx.fillStyle = '#64748b';
    ctx.font = `800 ${11 * dpr}px sans-serif`;
    ctx.fillText(labelX, ox + dw * 0.5 - 35 * dpr, oy + 24 * dpr);
    ctx.fillText(labelY, ox - 62 * dpr, oy - dh * 0.5);

    // Dibujar manijas interactivas de esquinas
    corners.forEach(c => {
      const vx = c.xCorner === 0 ? ox : ox + dw;
      const vy = c.yCorner === 1 ? oy : oy - dh;
      const rPx = c.val * scale;

      const dirX = c.xCorner === 0 ? 1 : -1;
      const dirY = c.yCorner === 1 ? -1 : 1;
      const arcMidX = vx + dirX * (rPx * 0.293);
      const arcMidY = vy + dirY * (rPx * 0.293);

      const isHover = hoverTarget && hoverTarget.id === c.id;
      const isActive = activeDrag && activeDrag.id === c.id;

      ctx.save();
      ctx.beginPath();
      ctx.arc(arcMidX, arcMidY, (isHover || isActive ? 9 : 7) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = isActive ? '#2563eb' : (isHover ? '#0f172a' : '#64748b');
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(arcMidX, arcMidY, 3 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#2563eb' : '#0f172a';
      ctx.fill();

      // Badge con medida R: XX mm
      const badgeText = `R: ${Math.round(c.val)} mm`;
      ctx.font = `bold ${10 * dpr}px monospace`;
      const textWidth = ctx.measureText(badgeText).width;
      const badgeX = arcMidX + dirX * 16 * dpr - (dirX < 0 ? textWidth + 8 * dpr : 0);
      const badgeY = arcMidY + dirY * 16 * dpr;

      ctx.fillStyle = isActive ? '#0b1329' : (isHover ? '#1e293b' : '#f8fafc');
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(badgeX, badgeY - 11 * dpr, textWidth + 10 * dpr, 17 * dpr, 4 * dpr) : ctx.rect(badgeX, badgeY - 11 * dpr, textWidth + 10 * dpr, 17 * dpr);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = (isActive || isHover) ? '#ffffff' : '#0f172a';
      ctx.fillText(badgeText, badgeX + 5 * dpr, badgeY + 1 * dpr);

      ctx.restore();
    });

    ctx.restore();
  }

  function drawCadProfile(ctx, ox, oy, dw, dh, scale, corners, isTransverse) {
    const activeCfg = getActiveTank();
    if (activeCfg.type === 'cylinder_horizontal') {
      if (isTransverse) {
        const radius = Math.min(dw, dh) / 2;
        ctx.arc(ox + dw / 2, oy - dh / 2, radius, 0, Math.PI * 2);
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    } else if (activeCfg.type === 'elliptical_horizontal') {
      if (isTransverse) {
        ctx.ellipse(ox + dw / 2, oy - dh / 2, dw / 2, dh / 2, 0, 0, Math.PI * 2);
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    } else if (activeCfg.type === 'step_notch') {
      if (isTransverse) {
        const sw = (Number(activeCfg.stepWidth) || 200) * scale;
        const sh = (Number(activeCfg.stepHeight) || 250) * scale;
        if (activeCfg.stepSide === 'bottom_right') {
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + dw - sw, oy);
          ctx.lineTo(ox + dw - sw, oy - sh);
          ctx.lineTo(ox + dw, oy - sh);
          ctx.lineTo(ox + dw, oy - dh);
          ctx.lineTo(ox, oy - dh);
          ctx.closePath();
        } else if (activeCfg.stepSide === 'bottom_left') {
          ctx.moveTo(ox + sw, oy);
          ctx.lineTo(ox + dw, oy);
          ctx.lineTo(ox + dw, oy - dh);
          ctx.lineTo(ox, oy - dh);
          ctx.lineTo(ox, oy - sh);
          ctx.lineTo(ox + sw, oy - sh);
          ctx.closePath();
        } else {
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + dw, oy);
          ctx.lineTo(ox + dw, oy - dh + sh);
          ctx.lineTo(ox + dw - sw, oy - dh + sh);
          ctx.lineTo(ox + dw - sw, oy - dh);
          ctx.lineTo(ox, oy - dh);
          ctx.closePath();
        }
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    } else if (activeCfg.type === 'double_tank') {
      if (isTransverse) {
        const eff = getEffectiveDimensions();
        const t = activeCfg.dimType === 'external' ? (Number(activeCfg.thickness) || 0) : 0;
        const W1 = eff.W * scale;
        const H1 = eff.H * scale;
        const W2 = Math.max(10, (Number(activeCfg.tank2Width) || eff.W) - 2 * t) * scale;
        const H2 = Math.max(10, (Number(activeCfg.tank2Height) || eff.H) - 2 * t) * scale;
        const gap = 100 * scale;

        ctx.rect(ox, oy - H1, W1, H1);
        ctx.rect(ox + W1 + gap, oy - H2, W2, H2);
        ctx.rect(ox + W1, oy - 40 * scale, gap, 30 * scale);
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    } else if (activeCfg.type === 'd_shape' && isTransverse) {
      const r_bf = (Number(activeCfg.d_r_bottom_front) || 250) * scale;
      const r_tf = (Number(activeCfg.d_r_top_front) || 120) * scale;
      const r_bk = (Number(activeCfg.d_r_back_corners) || 40) * scale;

      ctx.moveTo(ox + r_bk, oy);
      ctx.lineTo(ox + dw - r_bf, oy);
      ctx.arcTo(ox + dw, oy, ox + dw, oy - r_bf, r_bf);
      ctx.lineTo(ox + dw, oy - dh + r_tf);
      ctx.arcTo(ox + dw, oy - dh, ox + dw - r_tf, oy - dh, r_tf);
      ctx.lineTo(ox + r_bk, oy - dh);
      ctx.arcTo(ox, oy - dh, ox, oy - dh + r_bk, r_bk);
      ctx.lineTo(ox, oy - r_bk);
      ctx.arcTo(ox, oy, ox + r_bk, oy, r_bk);
    } else {
      if (corners.length >= 4) {
        const r_li = corners[0].val * scale;
        const r_ld = corners[1].val * scale;
        const r_sli = corners[2].val * scale;
        const r_sld = corners[3].val * scale;

        if (activeCfg.hasRecovecos && isTransverse && (activeCfg.recovecoEnabled !== false)) {
          // Chaflán de Chasis en el corte transversal (fiel a la Imagen 2)
          const recW = Math.min(dw * 0.75, (Number(activeCfg.recovecoWidth) || 190) * scale);
          const recH = Math.min(dh * 0.85, (Number(activeCfg.recovecoHeight) || 175) * scale);
          const stepW = Math.round(recW * 0.22);
          const isLeft = activeCfg.recovecoSide !== 'bottom_right';

          if (isLeft) {
            ctx.moveTo(ox + recW, oy);
            ctx.lineTo(ox + dw - r_ld, oy);
            ctx.arcTo(ox + dw, oy, ox + dw, oy - r_ld, r_ld);
            ctx.lineTo(ox + dw, oy - dh + r_sld);
            ctx.arcTo(ox + dw, oy - dh, ox + dw - r_sld, oy - dh, r_sld);
            ctx.lineTo(ox + r_sli, oy - dh);
            ctx.arcTo(ox, oy - dh, ox, oy - dh + r_sli, r_sli);
            ctx.lineTo(ox, oy - recH);
            ctx.lineTo(ox + stepW, oy - recH);
            ctx.lineTo(ox + recW, oy);
            ctx.closePath();
          } else {
            ctx.moveTo(ox + r_li, oy);
            ctx.lineTo(ox + dw - recW, oy);
            ctx.lineTo(ox + dw - stepW, oy - recH);
            ctx.lineTo(ox + dw, oy - recH);
            ctx.lineTo(ox + dw, oy - dh + r_sld);
            ctx.arcTo(ox + dw, oy - dh, ox + dw - r_sld, oy - dh, r_sld);
            ctx.lineTo(ox + r_sli, oy - dh);
            ctx.arcTo(ox, oy - dh, ox, oy - dh + r_sli, r_sli);
            ctx.lineTo(ox, oy - r_li);
            ctx.arcTo(ox, oy, ox + r_li, oy, r_li);
            ctx.closePath();
          }
        } else {
          ctx.moveTo(ox + r_li, oy);
          ctx.lineTo(ox + dw - r_ld, oy);
          ctx.arcTo(ox + dw, oy, ox + dw, oy - r_ld, r_ld);

          if (activeCfg.hasRecovecos && isTransverse) {
            const neckDepth = 20 * scale;
            const neckH = 32 * scale;
            ctx.lineTo(ox + dw, oy - dh + neckH);
            ctx.lineTo(ox + dw - neckDepth, oy - dh + neckH);
            ctx.lineTo(ox + dw - neckDepth, oy - dh);
            ctx.lineTo(ox + r_sli, oy - dh);
          } else {
            ctx.lineTo(ox + dw, oy - dh + r_sld);
            ctx.arcTo(ox + dw, oy - dh, ox + dw - r_sld, oy - dh, r_sld);
            ctx.lineTo(ox + r_sli, oy - dh);
          }

          ctx.arcTo(ox, oy - dh, ox, oy - dh + r_sli, r_sli);
          ctx.lineTo(ox, oy - r_li);
          ctx.arcTo(ox, oy, ox + r_li, oy, r_li);
          ctx.closePath();
        }
      } else {
        ctx.rect(ox, oy - dh, dw, dh);
      }
    }
  }

  // ==========================================================================
  // RENDERIZADO VISTA 3D EN CANVAS (MOTOR AXONOMÉTRICO PRECISO Y 100% EDITABLE)
  // ==========================================================================

  let current3DHandles = [];

  function project3D(x, y, z, cx, cy, scale) {
    // Rotación alrededor de eje vertical (Yaw)
    const cosY = Math.cos(isoAngleY), sinY = Math.sin(isoAngleY);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    // Inclinación (Pitch)
    const cosX = Math.cos(isoAngleX), sinX = Math.sin(isoAngleX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    return {
      x: cx + x1 * scale,
      y: cy - y2 * scale,
      depth: z2
    };
  }

  function render3DIsoView() {
    const ctx = cadCtx;
    const w = cadCanvas.width;
    const h = cadCanvas.height;
    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Fondo degradado de alta precisión técnica
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Eje de centro
    const cx = w * 0.5;
    const cy = h * 0.58;

    const eff = getEffectiveDimensions();
    const t = state.tank.dimType === 'external' ? (Number(state.tank.thickness) || 0) : 0;
    const maxDim = state.tank.type === 'double_tank'
      ? Math.max(
          eff.L, eff.W, eff.H,
          (Number(state.tank.tank2Length) || eff.L) - 2 * t,
          (Number(state.tank.tank2Width) || eff.W) - 2 * t,
          (Number(state.tank.tank2Height) || eff.H) - 2 * t
        )
      : Math.max(eff.L, eff.W, eff.H);
    const scale = (Math.min(w, h) * 0.44 / maxDim);

    currentBounds = { ox: cx, oy: cy, scale };
    current3DHandles = [];

    const L = eff.L, W = eff.W, H = eff.H;
    const curLevel = state.currentLevelMm;

    // Plano de piso sutil
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1 * dpr;
    const floorSize = maxDim * 0.9;
    const pF1 = project3D(-floorSize, 0, -floorSize, cx, cy, scale);
    const pF2 = project3D( floorSize, 0, -floorSize, cx, cy, scale);
    const pF3 = project3D( floorSize, 0,  floorSize, cx, cy, scale);
    const pF4 = project3D(-floorSize, 0,  floorSize, cx, cy, scale);

    ctx.beginPath();
    ctx.moveTo(pF1.x, pF1.y); ctx.lineTo(pF2.x, pF2.y);
    ctx.lineTo(pF3.x, pF3.y); ctx.lineTo(pF4.x, pF4.y);
    ctx.closePath();
    ctx.stroke();

    // RENDERIZAR SEGÚN TIPO DE ESTANQUE
    if (state.tank.type === 'double_tank') {
      const L2 = Math.max(10, (Number(state.tank.tank2Length) || eff.L) - 2 * t);
      const W2 = Math.max(10, (Number(state.tank.tank2Width) || eff.W) - 2 * t);
      const H2 = Math.max(10, (Number(state.tank.tank2Height) || eff.H) - 2 * t);
      const gap = 160;

      // Tanque 1 (Izquierdo)
      drawIsometricBox(ctx, cx, cy, scale, -L / 2, 0, -W - gap / 2, L, H, W, curLevel, H, 'T1');
      // Tanque 2 (Derecho con medidas independientes)
      drawIsometricBox(ctx, cx, cy, scale, -L2 / 2, 0, gap / 2, L2, H2, W2, curLevel, H2, 'T2');

      // Tubo de interconexión
      const pT1 = project3D(0, 40, -gap / 2, cx, cy, scale);
      const pT2 = project3D(0, 40, gap / 2, cx, cy, scale);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 8 * dpr;
      ctx.beginPath();
      ctx.moveTo(pT1.x, pT1.y); ctx.lineTo(pT2.x, pT2.y);
      ctx.stroke();

      // Manijas de Tanque 2
      const pT2L = project3D(L2 / 2, H2 * 0.5, gap / 2 + W2 * 0.5, cx, cy, scale);
      const pT2H = project3D(0, H2, gap / 2 + W2 * 0.5, cx, cy, scale);
      const pT2W = project3D(0, H2 * 0.5, gap / 2 + W2, cx, cy, scale);

      current3DHandles.push(
        { id: 'tank2Length', type: 'dim', label: 'Largo 2', val: Number(state.tank.tank2Length) || L, x: pT2L.x, y: pT2L.y, color: '#059669' },
        { id: 'tank2Height', type: 'dim', label: 'Alto 2', val: Number(state.tank.tank2Height) || H, x: pT2H.x, y: pT2H.y, color: '#059669' },
        { id: 'tank2Width',  type: 'dim', label: 'Ancho 2', val: Number(state.tank.tank2Width) || W, x: pT2W.x, y: pT2W.y, color: '#059669' }
      );

    } else if (state.tank.type === 'step_notch') {
      const sw = Math.min(W * 0.85, Number(state.tank.stepWidth) || 200);
      const sh = Math.min(H * 0.85, Number(state.tank.stepHeight) || 250);

      drawIsometricStepTank(ctx, cx, cy, scale, L, H, W, sw, sh, curLevel);

      // Manijas de escalón
      const pSW = project3D(L * 0.5, sh * 0.5, W * 0.5 - sw, cx, cy, scale);
      const pSH = project3D(L * 0.5, sh, W * 0.5 - sw * 0.5, cx, cy, scale);
      current3DHandles.push(
        { id: 'stepWidth',  type: 'step', label: 'Ancho Escalón', val: state.tank.stepWidth, x: pSW.x, y: pSW.y, color: '#2563eb' },
        { id: 'stepHeight', type: 'step', label: 'Alto Escalón', val: state.tank.stepHeight, x: pSH.x, y: pSH.y, color: '#2563eb' }
      );

    } else if (state.tank.type === 'cylinder_horizontal') {
      drawIsometricCylinder(ctx, cx, cy, scale, L, H, curLevel);

    } else {
      // Prisma Rectangular / D-Shape con esquinas redondeadas
      drawIsometricFilletedTank(ctx, cx, cy, scale, L, H, W, curLevel);
    }

    // MANIJAS 3D DIMENSIONALES GENERALES (Largo, Alto, Ancho)
    const pDimL = project3D(L * 0.5, H * 0.5, 0, cx, cy, scale);
    const pDimH = project3D(0, H, 0, cx, cy, scale);
    const pDimW = project3D(0, H * 0.5, W * 0.5, cx, cy, scale);

    current3DHandles.push(
      { id: 'tankLength', type: 'dim', label: 'Largo', val: state.tank.length, x: pDimL.x, y: pDimL.y, color: '#059669' },
      { id: 'tankHeight', type: 'dim', label: 'Alto',  val: state.tank.height, x: pDimH.x, y: pDimH.y, color: '#059669' },
      { id: 'tankWidth',  type: 'dim', label: 'Ancho', val: state.tank.width,  x: pDimW.x, y: pDimW.y, color: '#059669' }
    );

    // MANIJA 3D DE NIVEL DE COMBUSTIBLE
    const pLevel = project3D(L * 0.55, curLevel, 0, cx, cy, scale);
    current3DHandles.push(
      { id: 'level', type: 'level', label: 'Nivel', val: curLevel, x: pLevel.x, y: pLevel.y, color: '#d97706' }
    );

    // DIBUJAR TODAS LAS MANIJAS 3D CON SUS BADGES INTERACTIVOS
    current3DHandles.forEach(hnd => {
      const isHover = hoverTarget && hoverTarget.id === hnd.id;
      const isActive = activeDrag && activeDrag.id === hnd.id;

      ctx.save();
      ctx.beginPath();
      ctx.arc(hnd.x, hnd.y, (isActive || isHover ? 9 : 7) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5 * dpr;
      ctx.strokeStyle = isActive ? '#0f172a' : hnd.color;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hnd.x, hnd.y, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#0f172a' : hnd.color;
      ctx.fill();

      // Badge con valor SOLO cuando está activo o en hover (para mantener la vista limpia)
      if (isActive || isHover) {
        const labelText = hnd.label + ': ' + Math.round(hnd.val) + ' mm';
        ctx.font = 'bold ' + (11 * dpr) + 'px sans-serif';
        const tW = ctx.measureText(labelText).width;

        const bx = hnd.x + 12 * dpr;
        const by = hnd.y - 12 * dpr;

        ctx.fillStyle = '#0b1329';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by - 12 * dpr, tW + 14 * dpr, 22 * dpr, 5 * dpr) : ctx.rect(bx, by - 12 * dpr, tW + 14 * dpr, 22 * dpr);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(labelText, bx + 7 * dpr, by + 3 * dpr);
      }
      ctx.restore();
    });

    ctx.restore();
  }

  // ==========================================================================
  // DIBUJADO DE CUERPOS ISOMÉTRICOS CON FLUIDO
  // ==========================================================================


  
  function drawIsometricBox(ctx, cx, cy, scale, x0, y0, z0, L, H, W, curLevel, maxH, tag) {
    const dpr = window.devicePixelRatio || 1;
    const v = [
      project3D(x0,     y0,     z0,     cx, cy, scale),
      project3D(x0 + L, y0,     z0,     cx, cy, scale),
      project3D(x0 + L, y0,     z0 + W, cx, cy, scale),
      project3D(x0,     y0,     z0 + W, cx, cy, scale),
      project3D(x0,     y0 + H, z0,     cx, cy, scale),
      project3D(x0 + L, y0 + H, z0,     cx, cy, scale),
      project3D(x0 + L, y0 + H, z0 + W, cx, cy, scale),
      project3D(x0,     y0 + H, z0 + W, cx, cy, scale)
    ];

    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.40)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.6 * dpr;

    drawPoly(ctx, [v[4], v[5], v[6], v[7]], true, true);
    drawPoly(ctx, [v[1], v[2], v[6], v[5]], true, true);
    drawPoly(ctx, [v[2], v[3], v[7], v[6]], true, true);

    const lH = Math.max(0, Math.min(H, curLevel));
    if (lH > 0) {
      const lv = [
        project3D(x0,     y0 + lH, z0,     cx, cy, scale),
        project3D(x0 + L, y0 + lH, z0,     cx, cy, scale),
        project3D(x0 + L, y0 + lH, z0 + W, cx, cy, scale),
        project3D(x0,     y0 + lH, z0 + W, cx, cy, scale)
      ];
      ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.2 * dpr;
      drawPoly(ctx, [v[1], v[2], lv[2], lv[1]], true, true);
      drawPoly(ctx, [v[2], v[3], lv[3], lv[2]], true, true);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.70)';
      drawPoly(ctx, [lv[0], lv[1], lv[2], lv[3]], true, true);
    }
    ctx.restore();
  }

  function generateTankOutlinePolygon(W, H, type) {
    const pts = [];
    if (type === 'rectangular') {
      const r_li = Math.min(W/2, H/2, Number(state.tank.r_inf_li) || 0);
      const r_ld = Math.min(W/2, H/2, Number(state.tank.r_inf_ld) || 0);
      const r_sli = Math.min(W/2, H/2, Number(state.tank.r_sup_li) || 0);
      const r_sld = Math.min(W/2, H/2, Number(state.tank.r_sup_ld) || 0);
      const nSeg = 8;
      
      // Piso centro
      pts.push({ z: -W/2 + r_li, y: 0 });
      pts.push({ z: W/2 - r_ld, y: 0 });
      // Esquina inf der
      for (let i = 0; i <= nSeg; i++) {
        const th = -Math.PI/2 + (i / nSeg) * (Math.PI/2);
        pts.push({ z: W/2 - r_ld + r_ld * Math.cos(th), y: r_ld + r_ld * Math.sin(th) });
      }
      // Lado der
      pts.push({ z: W/2, y: H - r_sld });
      // Esquina sup der
      for (let i = 0; i <= nSeg; i++) {
        const th = (i / nSeg) * (Math.PI/2);
        pts.push({ z: W/2 - r_sld + r_sld * Math.cos(th), y: H - r_sld + r_sld * Math.sin(th) });
      }
      // Techo
      pts.push({ z: -W/2 + r_sli, y: H });
      // Esquina sup izq
      for (let i = 0; i <= nSeg; i++) {
        const th = Math.PI/2 + (i / nSeg) * (Math.PI/2);
        pts.push({ z: -W/2 + r_sli + r_sli * Math.cos(th), y: H - r_sli + r_sli * Math.sin(th) });
      }
      // Lado izq
      pts.push({ z: -W/2, y: r_li });
      // Esquina inf izq
      for (let i = 0; i <= nSeg; i++) {
        const th = Math.PI + (i / nSeg) * (Math.PI/2);
        pts.push({ z: -W/2 + r_li + r_li * Math.cos(th), y: r_li + r_li * Math.sin(th) });
      }
    } else if (type === 'cylinder_horizontal') {
      const R = H / 2;
      for (let i = 0; i < 32; i++) {
        const th = (i / 32) * Math.PI * 2;
        pts.push({ z: R * Math.sin(th), y: R + R * Math.cos(th) });
      }
    } else if (type === 'elliptical_horizontal') {
      const a = W / 2, b = H / 2;
      for (let i = 0; i < 32; i++) {
        const th = (i / 32) * Math.PI * 2;
        pts.push({ z: a * Math.sin(th), y: b + b * Math.cos(th) });
      }
    } else if (type === 'd_shape') {
      const r_bf = Math.min(W*0.8, H*0.8, Number(state.tank.d_r_bottom_front) || 200);
      const r_tf = Math.min(W*0.8, H*0.8, Number(state.tank.d_r_top_front) || 100);
      const r_bk = Math.min(W*0.2, H*0.2, Number(state.tank.d_r_back_corners) || 40);
      const nSeg = 8;
      
      pts.push({ z: -W/2 + r_bk, y: 0 });
      pts.push({ z: W/2 - r_bf, y: 0 });
      for (let i = 0; i <= nSeg; i++) {
        const th = -Math.PI/2 + (i / nSeg) * (Math.PI/2);
        pts.push({ z: W/2 - r_bf + r_bf * Math.cos(th), y: r_bf + r_bf * Math.sin(th) });
      }
      pts.push({ z: W/2, y: H - r_tf });
      for (let i = 0; i <= nSeg; i++) {
        const th = (i / nSeg) * (Math.PI/2);
        pts.push({ z: W/2 - r_tf + r_tf * Math.cos(th), y: H - r_tf + r_tf * Math.sin(th) });
      }
      pts.push({ z: -W/2 + r_bk, y: H });
      for (let i = 0; i <= nSeg; i++) {
        const th = Math.PI/2 + (i / nSeg) * (Math.PI/2);
        pts.push({ z: -W/2 + r_bk + r_bk * Math.cos(th), y: H - r_bk + r_bk * Math.sin(th) });
      }
      pts.push({ z: -W/2, y: r_bk });
      for (let i = 0; i <= nSeg; i++) {
        const th = Math.PI + (i / nSeg) * (Math.PI/2);
        pts.push({ z: -W/2 + r_bk + r_bk * Math.cos(th), y: r_bk + r_bk * Math.sin(th) });
      }
    } else if (type === 'step_notch') {
      const sw = Math.min(W * 0.85, Number(state.tank.stepWidth) || 200);
      const sh = Math.min(H * 0.85, Number(state.tank.stepHeight) || 250);
      pts.push({ z: -W/2, y: 0 });
      pts.push({ z: W/2 - sw, y: 0 });
      pts.push({ z: W/2 - sw, y: sh });
      pts.push({ z: W/2, y: sh });
      pts.push({ z: W/2, y: H });
      pts.push({ z: -W/2, y: H });
    }
    return pts;
  }

  function drawIsometricFilletedTank(ctx, cx, cy, scale, L, H, W, curLevel) {
    const dpr = window.devicePixelRatio || 1;
    const x0 = -L / 2;
    const pts = generateTankOutlinePolygon(W, H, state.tank.type);
    if (!pts.length) return;

    // Cara Posterior y Frontal proyectadas
    const pFront = pts.map(p => project3D(x0 + L, p.y, p.z, cx, cy, scale));
    const pBack = pts.map(p => project3D(x0, p.y, p.z, cx, cy, scale));

    ctx.save();

    // Relleno suave de cuerpo 3D
    ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.6 * dpr;

    // Dibujar aristas longitudinales de contorno
    for (let i = 0; i < pts.length; i += 2) {
      ctx.beginPath();
      ctx.moveTo(pBack[i].x, pBack[i].y);
      ctx.lineTo(pFront[i].x, pFront[i].y);
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.4)';
      ctx.stroke();
    }

    // Cara Posterior
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.8 * dpr;
    drawPoly(ctx, pBack, true, true);

    // FLUIDO 3D DE COMBUSTIBLE DIESEL ÁMBAR CON MENISCO
    if (curLevel > 0) {
      const lH = Math.min(H, curLevel);
      // Puntos bajo el nivel del líquido
      const liquidPts = [];
      let leftZ = 0, rightZ = 0;
      let minZ = Infinity, maxZ = -Infinity;

      for (let p of pts) {
        if (p.y <= lH) {
          liquidPts.push(p);
          if (p.z < minZ) minZ = p.z;
          if (p.z > maxZ) maxZ = p.z;
        }
      }

      if (liquidPts.length > 2) {
        const liqFront = liquidPts.map(p => project3D(x0 + L, p.y, p.z, cx, cy, scale));
        const liqBack = liquidPts.map(p => project3D(x0, p.y, p.z, cx, cy, scale));

        ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.2 * dpr;

        drawPoly(ctx, liqFront, true, true);

        // Superficie líquida superior
        const pL1 = project3D(x0, lH, minZ, cx, cy, scale);
        const pL2 = project3D(x0 + L, lH, minZ, cx, cy, scale);
        const pL3 = project3D(x0 + L, lH, maxZ, cx, cy, scale);
        const pL4 = project3D(x0, lH, maxZ, cx, cy, scale);

        ctx.fillStyle = 'rgba(245, 158, 11, 0.70)';
        drawPoly(ctx, [pL1, pL2, pL3, pL4], true, true);
      }
    }

    // Cara Frontal (primer plano)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.30)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.0 * dpr;
    drawPoly(ctx, pFront, true, true);

    ctx.restore();

    // MANIJAS 3D DE ESQUINAS Y BORDES
    if (state.tank.type === 'rectangular') {
      const r_li = Number(state.tank.r_inf_li) || 0;
      const r_ld = Number(state.tank.r_inf_ld) || 0;
      const r_sli = Number(state.tank.r_sup_li) || 0;
      const r_sld = Number(state.tank.r_sup_ld) || 0;

      const p_sli = project3D(x0 + L, H - r_sli * 0.3, -W / 2 + r_sli * 0.3, cx, cy, scale);
      const p_sld = project3D(x0 + L, H - r_sld * 0.3,  W / 2 - r_sld * 0.3, cx, cy, scale);
      const p_li  = project3D(x0 + L, r_li * 0.3,      -W / 2 + r_li * 0.3, cx, cy, scale);
      const p_ld  = project3D(x0 + L, r_ld * 0.3,       W / 2 - r_ld * 0.3, cx, cy, scale);

      current3DHandles.push(
        { id: 'r_sup_li', type: 'corner', label: 'Techo Izq', val: r_sli, x: p_sli.x, y: p_sli.y, color: '#2563eb' },
        { id: 'r_sup_ld', type: 'corner', label: 'Techo Der', val: r_sld, x: p_sld.x, y: p_sld.y, color: '#2563eb' },
        { id: 'r_inf_li', type: 'corner', label: 'Piso Izq',  val: r_li,  x: p_li.x,  y: p_li.y,  color: '#2563eb' },
        { id: 'r_inf_ld', type: 'corner', label: 'Piso Der',  val: r_ld,  x: p_ld.x,  y: p_ld.y,  color: '#2563eb' }
      );
    } else if (state.tank.type === 'd_shape') {
      const r_bf = Number(state.tank.d_r_bottom_front) || 200;
      const r_tf = Number(state.tank.d_r_top_front) || 100;
      const p_bf = project3D(x0 + L, r_bf * 0.3, W / 2 - r_bf * 0.3, cx, cy, scale);
      const p_tf = project3D(x0 + L, H - r_tf * 0.3, W / 2 - r_tf * 0.3, cx, cy, scale);

      current3DHandles.push(
        { id: 'd_r_bottom_front', type: 'corner', label: 'Frente Inf', val: r_bf, x: p_bf.x, y: p_bf.y, color: '#2563eb' },
        { id: 'd_r_top_front',    type: 'corner', label: 'Frente Sup', val: r_tf, x: p_tf.x, y: p_tf.y, color: '#2563eb' }
      );
    }
  }

  function drawIsometricStepTank(ctx, cx, cy, scale, L, H, W, sw, sh, curLevel) {
    const dpr = window.devicePixelRatio || 1;
    const x0 = -L / 2, y0 = 0, z0 = -W / 2;

    // Cuerpo inferior escalón + cuerpo completo superior
    drawIsometricBox(ctx, cx, cy, scale, x0, 0, z0, L, H, W - sw, curLevel, H, 'Main');
    drawIsometricBox(ctx, cx, cy, scale, x0, sh, z0 + W - sw, L, H - sh, sw, Math.max(0, curLevel - sh), H - sh, 'Step');
  }

  function drawIsometricCylinder(ctx, cx, cy, scale, L, H, curLevel) {
    const dpr = window.devicePixelRatio || 1;
    const R = H / 2;
    const x0 = -L / 2;

    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2 * dpr;

    // Generatrices cilíndricas
    const steps = 36;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const py = R + R * Math.cos(a);
      const pz = R * Math.sin(a);
      const p1 = project3D(x0, py, pz, cx, cy, scale);
      const p2 = project3D(x0 + L, py, pz, cx, cy, scale);

      if (i % 6 === 0) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }

    // Tapas circulares frontal y trasera
    const fPoints = [], bPoints = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const py = R + R * Math.cos(a);
      const pz = R * Math.sin(a);
      fPoints.push(project3D(x0 + L, py, pz, cx, cy, scale));
      bPoints.push(project3D(x0, py, pz, cx, cy, scale));
    }

    ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
    drawPoly(ctx, fPoints, true, true);
    drawPoly(ctx, bPoints, true, true);

    // Líquido cilíndrico
    if (curLevel > 0) {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.45)';
      ctx.strokeStyle = '#b45309';
      const lH = Math.min(H, curLevel);
      const lp1 = project3D(x0, lH, -R, cx, cy, scale);
      const lp2 = project3D(x0 + L, lH, -R, cx, cy, scale);
      const lp3 = project3D(x0 + L, lH, R, cx, cy, scale);
      const lp4 = project3D(x0, lH, R, cx, cy, scale);
      drawPoly(ctx, [lp1, lp2, lp3, lp4], true, true);
    }

    ctx.restore();
  }

  function drawPoly(ctx, pts, fill, stroke) {
    if (!pts || pts.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // ==========================================================================
  // EVENTOS DEL CANVAS (COMÚN PARA 2D Y 3D ISOMÉTRICO)
  // ==========================================================================

  function getCadPointerPos(e) {
    const rect = cadCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    return {
      x: (e.clientX - rect.left) * dpr,
      y: (e.clientY - rect.top) * dpr,
      clientX: e.clientX,
      clientY: e.clientY
    };
  }

  function handleCadMouseDown(e) {
    const pos = getCadPointerPos(e);
    const dpr = window.devicePixelRatio || 1;

    // --- MODO 3D ISOMÉTRICO ---
    if (state.viewMode === 'view-3d') {
      let hit3D = null;
      let minDist = Infinity;

      for (let hnd of current3DHandles) {
        const d = Math.hypot(pos.x - hnd.x, pos.y - hnd.y);
        if (d <= 26 * dpr && d < minDist) {
          minDist = d;
          hit3D = hnd;
        }
      }

      if (hit3D) {
        activeDrag = {
          type: '3d_handle',
          id: hit3D.id,
          handle: hit3D,
          startX: pos.x,
          startY: pos.y,
          origVal: Number(hit3D.id === 'level' ? state.currentLevelMm : state.tank[hit3D.id]) || 0
        };
        cadCanvas.style.cursor = 'crosshair';
        renderCad();
        return;
      }

      // Si no tocó ninguna manija, rotar la vista 3D en 360°
      isOrbitingIso = true;
      prevIsoMouseX = e.clientX;
      prevIsoMouseY = e.clientY;
      cadCanvas.style.cursor = 'grabbing';
      return;
    }

    // --- MODO CORTE 2D ---
    const { corners } = getActivePlaneConfig();
    const { ox, oy, dw, dh, scale } = currentBounds;

    let hitCorner = null;
    let minCornerDist = Infinity;

    for (let c of corners) {
      const vx = c.xCorner === 0 ? ox : ox + dw;
      const vy = c.yCorner === 1 ? oy : oy - dh;
      const rPx = c.val * scale;
      const dirX = c.xCorner === 0 ? 1 : -1;
      const dirY = c.yCorner === 1 ? -1 : 1;
      const arcMidX = vx + dirX * (rPx * 0.293);
      const arcMidY = vy + dirY * (rPx * 0.293);

      const d = Math.hypot(pos.x - arcMidX, pos.y - arcMidY);
      if (d <= 28 * dpr && d < minCornerDist) {
        minCornerDist = d;
        hitCorner = c;
      }
    }

    if (hitCorner) {
      activeDrag = {
        type: 'corner',
        id: hitCorner.id,
        corner: hitCorner,
        startX: pos.x,
        startY: pos.y,
        origVal: hitCorner.val
      };
      cadCanvas.style.cursor = 'crosshair';
      renderCad();
      return;
    }

    const curLevel = state.currentLevelMm;
    const liquidTopY = oy - curLevel * scale;
    if (Math.abs(pos.y - liquidTopY) <= 18 * dpr && pos.x >= ox - 40 && pos.x <= ox + dw + 120 * dpr) {
      activeDrag = {
        type: 'level',
        startX: pos.x,
        startY: pos.y,
        origLevel: curLevel
      };
      cadCanvas.style.cursor = 'ns-resize';
      renderCad();
    }
  }

  function handleCadMouseMove(e) {
    const pos = getCadPointerPos(e);
    const dpr = window.devicePixelRatio || 1;

    // --- ARRASTRE ACTIVO EN 3D ---
    if (activeDrag && activeDrag.type === '3d_handle') {
      const deltaY = (activeDrag.startY - pos.y) / dpr;
      const deltaX = (pos.x - activeDrag.startX) / dpr;
      const motion = (activeDrag.handle.type === 'dim' && activeDrag.id !== 'tankHeight') ? (deltaX - deltaY) : deltaY;

      let deltaMm = Math.round(motion * 2.0);
      let newVal = activeDrag.origVal + deltaMm;
      newVal = Math.round(newVal / 5) * 5;

      if (activeDrag.id === 'level') {
        newVal = Math.max(0, Math.min(state.calcCache.effH, newVal));
        state.currentLevelMm = newVal;
        const slider = document.getElementById('levelSlider');
        const numInput = document.getElementById('levelNumberInput');
        if (slider) slider.value = newVal;
        if (numInput) numInput.value = newVal;
      } else if (activeDrag.handle.type === 'dim') {
        newVal = Math.max(100, Math.min(3500, newVal));
        state.tank[activeDrag.id] = newVal;
        const inputEl = document.getElementById(activeDrag.id);
        if (inputEl) inputEl.value = newVal;
      } else {
        // Fillets y Step
        const maxR = Math.round(Math.min(state.tank.width / 2, state.tank.height / 2, state.tank.length / 2));
        newVal = Math.max(0, Math.min(maxR, newVal));
        state.tank[activeDrag.id] = newVal;
        const inputEl = document.getElementById(activeDrag.id);
        if (inputEl) inputEl.value = newVal;
      }

      updateAllUI();
      renderCad();
      return;
    }

    // --- ROTACIÓN DE CÁMARA 3D ISOMÉTRICA ---
    if (isOrbitingIso) {
      const deltaX = e.clientX - prevIsoMouseX;
      const deltaY = e.clientY - prevIsoMouseY;
      prevIsoMouseX = e.clientX;
      prevIsoMouseY = e.clientY;

      isoAngleY += deltaX * 0.008;
      isoAngleX = Math.max(0.1, Math.min(1.2, isoAngleX + deltaY * 0.008));
      renderCad();
      return;
    }

    // --- ARRASTRE ACTIVO EN 2D ---
    if (activeDrag) {
      const { ox, oy, dw, dh, scale } = currentBounds;
      if (activeDrag.type === 'corner') {
        const c = activeDrag.corner;
        const vx = c.xCorner === 0 ? ox : ox + dw;
        const vy = c.yCorner === 1 ? oy : oy - dh;

        const dx = (pos.x - vx) * (c.xCorner === 0 ? 1 : -1);
        const dy = (vy - pos.y) * (c.yCorner === 1 ? 1 : -1);
        const dragDist = Math.max(0, (dx + dy) / 2);

        let newRadius = Math.round(dragDist / scale);
        newRadius = Math.round(newRadius / 5) * 5;
        const maxR = Math.round(Math.min(dw / scale / 2, dh / scale / 2));
        newRadius = Math.max(0, Math.min(maxR, newRadius));

        state.tank[c.id] = newRadius;
        const inputEl = document.getElementById(c.id);
        if (inputEl) inputEl.value = newRadius;

        updateAllUI();
        renderCad();
      } else if (activeDrag.type === 'level') {
        const distFromBottomPx = oy - pos.y;
        let newLevel = Math.round(distFromBottomPx / scale);
        newLevel = Math.max(0, Math.min(state.calcCache.effH, newLevel));

        state.currentLevelMm = newLevel;
        const slider = document.getElementById('levelSlider');
        const numInput = document.getElementById('levelNumberInput');
        if (slider) slider.value = newLevel;
        if (numInput) numInput.value = newLevel;

        updateAllUI();
        renderCad();
      }
      return;
    }

    // --- HOVER HANDLING ---
    let newHover = null;
    if (state.viewMode === 'view-3d') {
      let minDist = Infinity;
      for (let hnd of current3DHandles) {
        const d = Math.hypot(pos.x - hnd.x, pos.y - hnd.y);
        if (d <= 22 * dpr && d < minDist) {
          minDist = d;
          newHover = { type: '3d_handle', id: hnd.id };
        }
      }
      cadCanvas.style.cursor = newHover ? 'pointer' : 'grab';
    } else {
      const { corners } = getActivePlaneConfig();
      const { ox, oy, dw, dh, scale } = currentBounds;
      let minCornerDist = Infinity;
      for (let c of corners) {
        const vx = c.xCorner === 0 ? ox : ox + dw;
        const vy = c.yCorner === 1 ? oy : oy - dh;
        const rPx = c.val * scale;
        const dirX = c.xCorner === 0 ? 1 : -1;
        const dirY = c.yCorner === 1 ? -1 : 1;
        const arcMidX = vx + dirX * (rPx * 0.293);
        const arcMidY = vy + dirY * (rPx * 0.293);

        const d = Math.hypot(pos.x - arcMidX, pos.y - arcMidY);
        if (d <= 22 * dpr && d < minCornerDist) {
          minCornerDist = d;
          newHover = { type: 'corner', id: c.id };
        }
      }

      if (!newHover) {
        const curLevel = state.currentLevelMm;
        const liquidTopY = oy - curLevel * scale;
        if (Math.abs(pos.y - liquidTopY) <= 15 * dpr && pos.x >= ox - 40 && pos.x <= ox + dw + 120 * dpr) {
          newHover = { type: 'level' };
        }
      }
      cadCanvas.style.cursor = newHover ? (newHover.type === 'corner' ? 'crosshair' : 'ns-resize') : 'default';
    }

    if (newHover !== hoverTarget) {
      hoverTarget = newHover;
      renderCad();
    }
  }

  function handleCadMouseUp() {
    isOrbitingIso = false;
    activeDrag = null;
    if (cadCanvas) {
      cadCanvas.style.cursor = (state.viewMode === 'view-3d') ? 'grab' : (hoverTarget ? (hoverTarget.type === 'corner' ? 'crosshair' : 'ns-resize') : 'default');
    }
    renderCad();
  }


  // ==========================================================================
  // 4. EXPORTACIÓN EXCEL (.XLSX) Y CSV (95 PUNTOS POR FRECUENCIA HZ)
  // ==========================================================================

  function sanitizeFileToken(str) {
    return String(str || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function buildExportBaseName(mode = 'single') {
    const plate = sanitizeFileToken(state.vehicle.plate) || 'CAMION';
    const totalPoints = (state.calcCache.calibrationRows && state.calcCache.calibrationRows.length) || 95;

    if (mode === 'both') {
      const sn1 = sanitizeFileToken(state.tank.sensorSn);
      const sn2 = sanitizeFileToken(state.tank2.sensorSn);
      const snPart = [
        sn1 ? `SN1-${sn1}` : 'S1',
        sn2 ? `SN2-${sn2}` : 'S2'
      ].join('_');
      return `${plate}_${snPart}_DobleEstanque_${totalPoints}pts`;
    }

    const activeCfg = getActiveTank();
    const sn = sanitizeFileToken(activeCfg && activeCfg.sensorSn);
    const vol = state.calcCache.totalVolume || 0;
    const sensorTag = state.isDualTank
      ? `Sensor${state.activeTank}${sn ? `_SN${sn}` : ''}`
      : (sn ? `SN${sn}` : 'Sensor1');
    return `${plate}_${sensorTag}_${totalPoints}pts_${vol}L`;
  }

  function buildExportFileName(mode = 'single', ext = 'xlsx') {
    if (mode === 'single' && state.customFileNameEdited && state.customFileName) {
      const cleaned = state.customFileName
        .replace(/\.(xlsx|csv)$/i, '')
        .replace(/[\\/:*?"<>|]+/g, '_')
        .trim();
      if (cleaned) return `${cleaned}.${ext}`;
    }
    return `${buildExportBaseName(mode)}.${ext}`;
  }

  async function exportAoooGExcel() {
    if (!window.ExcelJS) {
      showToast('Error: Librería ExcelJS no cargada.');
      return;
    }

    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = 'Vikar Calibración AoooG';
      const sheetName = state.isDualTank ? `Sensor_${state.activeTank}` : 'Calibration';
      const ws = wb.addWorksheet(sheetName);

      // Formato oficial limpio que recepciona el sensor: SOLO 3 columnas (Data, Level, Volume)
      ws.columns = [
        { header: 'Data', key: 'data', width: 12 },
        { header: 'Level', key: 'level', width: 12 },
        { header: 'Volume', key: 'volume', width: 12 }
      ];

      const headerRow = ws.getRow(1);
      headerRow.font = { name: 'Calibri', size: 11, bold: true };
      headerRow.alignment = { horizontal: 'left', vertical: 'middle' };
      for (let c = 1; c <= 3; c++) {
        headerRow.getCell(c).numFmt = '@';
      }

      const rows = state.calcCache.calibrationRows;

      rows.forEach((r, idx) => {
        const excelRowNum = idx + 2;
        const row = ws.getRow(excelRowNum);

        // Valores fijos exactos sin fórmulas ni separadores de miles
        row.getCell(1).value = Math.round(Number(r.dataVal) || 0);
        row.getCell(2).value = Math.round(Number(r.levelVal) || 0);
        row.getCell(3).value = Number((Number(r.volumeVal) || 0).toFixed(1));

        row.getCell(1).numFmt = '0';
        row.getCell(2).numFmt = '0';
        row.getCell(3).numFmt = '0.0';
        row.font = { name: 'Calibri', size: 11, bold: false };
      });

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const fileName = buildExportFileName('single', 'xlsx');

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(link.href);

      showToast(`Excel descargado: ${fileName}`);
    } catch (err) {
      console.error(err);
      showToast('Error al generar el archivo Excel.');
    }
  }

  async function exportBothAoooGExcel() {
    if (!window.ExcelJS) {
      showToast('Error: Librería ExcelJS no cargada.');
      return;
    }

    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = 'Vikar Calibración AoooG - Doble Estanque';

      const t1Rows = (state.calcCache.tank1 && state.calcCache.tank1.calibrationRows) || [];
      const t2Rows = (state.calcCache.tank2 && state.calcCache.tank2.calibrationRows) || [];

      function fillSheet(ws, rows) {
        // Formato oficial limpio: SOLO 3 columnas (Data, Level, Volume)
        ws.columns = [
          { header: 'Data', key: 'data', width: 12 },
          { header: 'Level', key: 'level', width: 12 },
          { header: 'Volume', key: 'volume', width: 12 }
        ];
        const hRow = ws.getRow(1);
        hRow.font = { name: 'Calibri', size: 11, bold: true };
        hRow.alignment = { horizontal: 'left', vertical: 'middle' };
        for (let c = 1; c <= 3; c++) {
          hRow.getCell(c).numFmt = '@';
        }

        rows.forEach((r, idx) => {
          const excelRowNum = idx + 2;
          const row = ws.getRow(excelRowNum);

          row.getCell(1).value = Math.round(Number(r.dataVal) || 0);
          row.getCell(2).value = Math.round(Number(r.levelVal) || 0);
          row.getCell(3).value = Number((Number(r.volumeVal) || 0).toFixed(1));

          row.getCell(1).numFmt = '0';
          row.getCell(2).numFmt = '0';
          row.getCell(3).numFmt = '0.0';
          row.font = { name: 'Calibri', size: 11, bold: false };
        });
      }

      const ws1 = wb.addWorksheet('Sensor_1');
      fillSheet(ws1, t1Rows);

      const ws2 = wb.addWorksheet('Sensor_2');
      fillSheet(ws2, t2Rows);

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const fileName = buildExportFileName('both', 'xlsx');

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(link.href);

      showToast(`Libro Excel descargado: ${fileName}`);
    } catch (err) {
      console.error(err);
      showToast('Error al exportar ambos sensores a Excel.');
    }
  }

  function exportCSV() {
    const rows = state.calcCache.calibrationRows;
    let csv = '\uFEFFsep=,\r\nData,Level,Volume\r\n';
    rows.forEach(r => {
      csv += `${r.dataVal},${r.levelVal},${r.volumeVal.toFixed(1)}\r\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const csvFileName = buildExportFileName('single', 'csv');
    link.download = csvFileName;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast(`CSV descargado: ${csvFileName}`);
  }

  function copyTableToClipboard() {
    const rows = state.calcCache.calibrationRows;
    let text = 'Data\tLevel\tVolume\n';
    rows.forEach(r => {
      text += `${r.dataVal}\t${r.levelVal}\t${r.volumeVal.toFixed(1)}\n`;
    });
    navigator.clipboard.writeText(text).then(() => {
      showToast('Tabla copiada al portapapeles.');
    });
  }

  // ==========================================================================
  // 5. INTERFAZ DE USUARIO Y TELEMETRÍA
  // ==========================================================================

  function updateAllUI() {
    computeStrappingTable();

    const H = state.calcCache.effH;
    const slider = document.getElementById('levelSlider');
    const numInput = document.getElementById('levelNumberInput');

    if (slider) {
      slider.max = H;
      if (state.currentLevelMm > H) state.currentLevelMm = H;
      slider.value = state.currentLevelMm;
    }
    if (numInput) {
      numInput.max = H;
      numInput.value = state.currentLevelMm;
    }

    const curVol = getVolumeAtHeight(state.currentLevelMm);
    const totalVol = state.calcCache.totalVolume;
    const emptyVol = Math.max(0, totalVol - curVol);
    const pct = totalVol > 0 ? (curVol / totalVol) * 100 : 0;

    const dataMin = Number(state.sensor.dataMin != null ? state.sensor.dataMin : 0);
    const dataMax = Number(state.sensor.dataMax != null ? state.sensor.dataMax : 5000);
    const freqEmpty = Number(state.sensor.freqEmpty != null ? state.sensor.freqEmpty : 15000);
    const freqFull = Number(state.sensor.freqFull != null ? state.sensor.freqFull : 10000);

    const frac = state.currentLevelMm / (H || 1);
    const curRaw = Math.round(dataMin + frac * (dataMax - dataMin));

    let curFreq;
    if (freqEmpty > 0 && freqFull > 0) {
      const inv = (1 / freqEmpty) + frac * ((1 / freqFull) - (1 / freqEmpty));
      curFreq = inv > 0 ? Math.round(1 / inv) : Math.round(freqEmpty + frac * (freqFull - freqEmpty));
    } else {
      curFreq = Math.round(freqEmpty + frac * (freqFull - freqEmpty));
    }

    const curM3 = (curVol / 1000).toFixed(4);
    const totalM3 = (totalVol / 1000).toFixed(4);
    const emptyM3 = (emptyVol / 1000).toFixed(4);

    setText('telemetryLevelTag', `${state.currentLevelMm} mm`);
    setText('telemetryVolume', `${curVol.toFixed(1)} L`);
    setText('telemetryPct', `${curM3} m³ (${pct.toFixed(1)}%)`);
    setText('telemetryTotal', `${totalVol.toFixed(1)} L`);
    setText('telemetryTotalSub', `${totalM3} m³ (100%)`);
    setText('telemetryEmpty', `${emptyVol.toFixed(1)} L`);
    setText('telemetryEmptySub', `${emptyM3} m³ restante`);
    setText('telemetryRaw', `${curRaw}`);
    setText('telemetryFreq', `${curFreq.toLocaleString('es-CL')} Hz`);
    setText('telemetryFreqSub', `Dato ${curRaw} (Escala 0–5000)`);

    updateDeltaFreq();

    setText('sideTotalVolume', `${totalVol.toFixed(1)} L (${totalM3} m³)`);
    setText('sideCurrentLiquid', `${curVol.toFixed(1)} L (${curM3} m³)`);
    setText('sideEmptySpace', `${emptyVol.toFixed(1)} L (${emptyM3} m³)`);

    if (state.isDualTank) {
      const v1 = state.calcCache.tank1 ? state.calcCache.tank1.totalVolume : 0;
      const v2 = state.calcCache.tank2 ? state.calcCache.tank2.totalVolume : 0;
      const h1 = state.calcCache.tank1 ? state.calcCache.tank1.H : 0;
      const h2 = state.calcCache.tank2 ? state.calcCache.tank2.H : 0;
      const vTotalComb = (v1 + v2).toFixed(1);
      const m3Comb = ((v1 + v2) / 1000).toFixed(4);

      setText('badgeVolTank1', `${v1.toFixed(1)} L`);
      setText('badgeVolTank2', `${v2.toFixed(1)} L`);

      setText('deckDualVol1', `${v1.toFixed(1)} L`);
      setText('deckDualSub1', `H: ${h1} mm • ${(v1 / 1000).toFixed(4)} m³`);

      setText('deckDualVol2', `${v2.toFixed(1)} L`);
      setText('deckDualSub2', `H: ${h2} mm • ${(v2 / 1000).toFixed(4)} m³`);

      setText('deckDualTotalCombined', `${vTotalComb} L`);
      setText('deckDualTotalSub', `${m3Comb} m³ (Suma 2 Sensores)`);

      const deckDual = document.getElementById('deckDualSummary');
      if (deckDual) deckDual.style.display = 'grid';

      const btnBoth = document.getElementById('btnExportBothExcel');
      if (btnBoth) btnBoth.style.display = 'inline-flex';

      const activeTag = document.getElementById('lblActiveTankTag');
      if (activeTag) activeTag.innerText = `Estanque ${state.activeTank} (Sensor ${state.activeTank})`;

      const lblVolTitle = document.getElementById('lblTelemetryVolTitle');
      if (lblVolTitle) lblVolTitle.innerText = `Volumen Estanque ${state.activeTank}`;

      const lblTotTitle = document.getElementById('lblTelemetryTotalTitle');
      if (lblTotTitle) lblTotTitle.innerText = `Capacidad Estanque ${state.activeTank}`;

      const lblBtnExport = document.getElementById('lblBtnTableExport');
      if (lblBtnExport) {
        lblBtnExport.innerText = `Descargar Excel Sensor ${state.activeTank} (.xlsx)`;
      }
    } else {
      const deckDual = document.getElementById('deckDualSummary');
      if (deckDual) deckDual.style.display = 'none';

      const btnBoth = document.getElementById('btnExportBothExcel');
      if (btnBoth) btnBoth.style.display = 'none';

      const activeTag = document.getElementById('lblActiveTankTag');
      if (activeTag) activeTag.innerText = 'Estanque 1';

      const lblVolTitle = document.getElementById('lblTelemetryVolTitle');
      if (lblVolTitle) lblVolTitle.innerText = 'Volumen Actual';

      const lblTotTitle = document.getElementById('lblTelemetryTotalTitle');
      if (lblTotTitle) lblTotTitle.innerText = 'Capacidad Total';

      const lblBtnExport = document.getElementById('lblBtnTableExport');
      if (lblBtnExport) {
        lblBtnExport.innerText = 'Descargar Excel (.xlsx) [95 Puntos]';
      }
    }

    renderTable();
    if (state.viewMode === 'view-3d') {
      updateThreeTank();
    } else {
      renderCad();
    }
    syncFieldCorrectionUI();
    syncWizardUI();
  }

  function updateDeltaFreq() {
    const active = getActiveTank();
    const fEmpty = Number(active && active.freqEmpty != null ? active.freqEmpty : (state.sensor.freqEmpty != null ? state.sensor.freqEmpty : 15000));
    const fFull = Number(active && active.freqFull != null ? active.freqFull : (state.sensor.freqFull != null ? state.sensor.freqFull : 10000));
    const dMin = Number(state.sensor.dataMin != null ? state.sensor.dataMin : 0);
    const dMax = Number(state.sensor.dataMax != null ? state.sensor.dataMax : 5000);
    const delta = Math.abs(fEmpty - fFull);
    setText('lblDeltaFreq', `Δ ${delta.toLocaleString('es-CL')} Hz`);
    setText('lblTableHzSummary', `Escala Data: ${dMin} → ${dMax} • ${fEmpty}→${fFull} Hz • 95 Puntos`);
  }

  function renderTable() {
    const tbody = document.getElementById('calibrationTableBody');
    if (!tbody) return;

    const rows = state.calcCache.calibrationRows;
    const curLevel = state.currentLevelMm;

    const lblTitle = document.getElementById('lblTableTitle');
    if (lblTitle) {
      if (state.isImported) {
        lblTitle.innerText = `Tabla de Calibración Importada (${rows.length} Puntos Oficiales)`;
      } else if (state.isDualTank) {
        lblTitle.innerText = `Tabla de Calibración AoooG - Estanque ${state.activeTank} (Sensor ${state.activeTank}) [${rows.length} Puntos]`;
      } else if (state.tableMode === 100) {
        lblTitle.innerText = 'Tabla de Calibración AoooG (100 Posiciones BLE - Slots 0 a 99)';
      } else {
        lblTitle.innerText = `Tabla de Calibración AoooG (${rows.length} Puntos de Aforo)`;
      }
    }

    const btnToggle = document.getElementById('btnToggleTable100');
    if (btnToggle) {
      btnToggle.innerText = state.tableMode === 100 ? 'Ver 30 Puntos' : 'Ver 100 Posiciones (BLE)';
    }

    const btnUpload = document.getElementById('btnTableUploadBle');
    if (btnUpload) {
      btnUpload.style.display = (bleState.isConnected || bleState.isSimulated) ? 'inline-flex' : 'none';
    }

    let html = '';
    const stepMm = Math.max(3, Math.round(state.calcCache.effH / (rows.length || 1)));
    rows.forEach(r => {
      const isActive = Math.abs(r.levelVal - curLevel) <= stepMm;
      const freqText = r.freqVal != null ? `${Number(r.freqVal).toLocaleString('es-CL')} Hz` : '-- Hz';
      html += `
        <tr class="${isActive ? 'active-row' : ''}">
          <td><strong>${r.rowNum}</strong></td>
          <td><strong style="color: #0284c7;">${r.dataVal}</strong> <span class="code-pill">${r.dataFormula}</span></td>
          <td><span style="color: #475569; font-weight: 700;">${freqText}</span></td>
          <td>${r.levelVal} mm</td>
          <td><strong>${r.volumeVal.toFixed(1)} L</strong></td>
          <td>${r.pct.toFixed(1)} %</td>
        </tr>
      `;
    });

    tbody.innerHTML = html;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
  }

  function showToast(msg) {
    let toast = document.getElementById('appToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'appToast';
      toast.className = 'toast-notice';
      document.body.appendChild(toast);
    }
    toast.innerText = msg;
    toast.className = 'toast-notice show';
    setTimeout(() => {
      toast.className = 'toast-notice';
    }, 3000);
  }

  function toggleGeometrySubsections() {
    const type = state.tank.type;
    const secStep = document.getElementById('secStepTank');
    const secDouble = document.getElementById('secDoubleTank');
    const secDShape = document.getElementById('secDShapeTank');
    const secRadTrans = document.getElementById('secRadiiTransverse');
    const secRadLong = document.getElementById('secRadiiLongitudinal');
    const secRadVert = document.getElementById('secRadiiVertical');

    if (secStep) secStep.style.display = (type === 'step_notch') ? 'block' : 'none';
    if (secDouble) secDouble.style.display = (type === 'double_tank') ? 'block' : 'none';
    if (secDShape) secDShape.style.display = (type === 'd_shape') ? 'block' : 'none';

    const showRadii = (type === 'rectangular');
    if (secRadTrans) secRadTrans.style.display = showRadii ? 'block' : 'none';
    if (secRadLong) secRadLong.style.display = showRadii ? 'block' : 'none';
    if (secRadVert) secRadVert.style.display = showRadii ? 'block' : 'none';
  }

  // ==========================================================================
  // 6. EVENTOS Y VINCULACIÓN
  // ==========================================================================

  // ==========================================================================
  // 5. VISOR 3D REAL CON THREE.JS (TEXTURAS ROTOMOLDEADAS REALES Y 2 CINTAS)
  // ==========================================================================
  let threeScene = null;
  let threeCamera = null;
  let threeRenderer = null;
  let threeControls = null;
  let threeTankGroup = null;
  let threeTankMesh = null;
  let threeTankEdges = null;
  let threeLiquidMesh = null;
  let threeProbeMesh = null;
  let threeStrapsMesh = null;
  let threeGrid = null;
  let threeAnimFrame = null;
  let cachedRotomoldTexture = null;

  // Generador de textura procedural para plástico rotomoldeado PEHD (piel de naranja / microporos)
  function getRotomoldTexture() {
    if (cachedRotomoldTexture) return cachedRotomoldTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const imgData = ctx.createImageData(512, 512);
    const data = imgData.data;

    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        // Grano fino aleatorio de polietileno
        const nGrain = (Math.random() - 0.5) * 40;
        // Ondulación estocástica de matriz de molde rotacional
        const nCell = (Math.sin(x * 0.22) * Math.cos(y * 0.22) + Math.cos(x * 0.11 + y * 0.14)) * 14;
        const nWave = Math.sin(x * 0.035) * Math.sin(y * 0.035) * 8;

        const val = Math.max(0, Math.min(255, Math.round(128 + nGrain + nCell + nWave)));
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    cachedRotomoldTexture = new THREE.CanvasTexture(canvas);
    cachedRotomoldTexture.wrapS = THREE.RepeatWrapping;
    cachedRotomoldTexture.wrapT = THREE.RepeatWrapping;
    cachedRotomoldTexture.repeat.set(5, 5);
    return cachedRotomoldTexture;
  }

  function initThreeViewer() {
    const container = document.getElementById('threeContainer');
    if (!container || threeRenderer || !window.THREE) return;

    const width = container.clientWidth || 600;
    const height = 420;

    // Escena profesional con fondo grafito oscuro de estudio industrial
    threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(0x0b0f17);

    // Cámara de perspectiva
    threeCamera = new THREE.PerspectiveCamera(45, width / height, 1, 10000);
    threeCamera.position.set(900, 700, 1100);

    // Renderer WebGL con antialiasing
    threeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    threeRenderer.setSize(width, height);
    threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    threeRenderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(threeRenderer.domElement);

    // OrbitControls: rotación suave 360°, zoom con scroll, desplazamiento con clic derecho
    if (THREE.OrbitControls) {
      threeControls = new THREE.OrbitControls(threeCamera, threeRenderer.domElement);
      threeControls.enableDamping = true;
      threeControls.dampingFactor = 0.08;
      threeControls.enablePan = true;
      threeControls.enableZoom = true;
      threeControls.minDistance = 20;
      threeControls.maxDistance = 8000;
    }

    // Iluminación industrial de estudio: luces neutras y sobrias sin tintes fluorescentes
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    threeScene.add(ambientLight);

    // Luz cenital principal (destaca curvas y canales de las 2 cinchas)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(1200, 1800, 1400);
    threeScene.add(keyLight);

    // Luz de relleno suave neutra
    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.45);
    fillLight.position.set(-1200, 800, -1000);
    threeScene.add(fillLight);

    // Luz de contorno superior para destacar aristas redondeadas
    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 0.35);
    rimLight.position.set(0, 1200, -1400);
    threeScene.add(rimLight);

    // Luz inferior suave para sombras de contacto
    const bottomLight = new THREE.DirectionalLight(0x1e293b, 0.25);
    bottomLight.position.set(0, -1000, 0);
    threeScene.add(bottomLight);

    function animate() {
      threeAnimFrame = requestAnimationFrame(animate);
      if (threeControls) threeControls.update();
      if (threeRenderer && threeScene && threeCamera) {
        threeRenderer.render(threeScene, threeCamera);
      }
    }
    animate();

    window.addEventListener('resize', onThreeResize);
  }

  function onThreeResize() {
    const container = document.getElementById('threeContainer');
    if (!container || !threeRenderer || !threeCamera) return;
    const width = container.clientWidth;
    if (width > 0) {
      threeCamera.aspect = width / 420;
      threeCamera.updateProjectionMatrix();
      threeRenderer.setSize(width, 420);
    }
  }

  function create3DCylinderTankGeometry(radius, length, radialSegments = 64) {
    const geom = new THREE.CylinderGeometry(radius, radius, length, radialSegments, 16);
    geom.rotateX(Math.PI / 2);
    geom.translate(0, radius, 0);
    geom.computeVertexNormals();
    return geom;
  }

  function create3DCylinderLiquidGeometry(radius, length, curLevel, radialSegments = 48) {
    const R = Math.max(1, radius - 2);
    const L = Math.max(1, length - 4);
    const H = 2 * radius;
    const clampedLevel = Math.max(0, Math.min(H, curLevel));
    if (clampedLevel <= 1) return null;

    if (clampedLevel >= H - 2) {
      const geom = new THREE.CylinderGeometry(R, R, L, radialSegments);
      geom.rotateX(Math.PI / 2);
      geom.translate(0, radius, 0);
      geom.computeVertexNormals();
      return geom;
    }

    const yCenter = radius;
    const ySurface = clampedLevel;
    const dy = ySurface - yCenter;
    const halfChord = Math.sqrt(Math.max(0, R * R - dy * dy));

    const angleRight = Math.atan2(dy, halfChord);
    const angleLeft = Math.atan2(dy, -halfChord);

    const shape = new THREE.Shape();
    shape.moveTo(halfChord, ySurface);
    shape.absarc(0, yCenter, R, angleRight, angleLeft, true);
    shape.lineTo(halfChord, ySurface);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: L,
      bevelEnabled: false,
      curveSegments: 36
    });
    geom.translate(0, 0, -L / 2);
    geom.computeVertexNormals();
    return geom;
  }

  function create3DTankGeometry(w, h, l, rI, rS, rV, seg = 44, isLiquid = false, liqH = h, tCfg = getActiveTank()) {
    const geom = new THREE.BoxGeometry(w, h, l, seg, seg, seg);
    const pos = geom.attributes.position;
    const v = new THREE.Vector3();
    const maxR = Math.min(w / 2 - 0.5, l / 2 - 0.5, h / 2 - 0.5);

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);

      const isFront = v.z >= 0;
      const isRight = v.x >= 0;
      const isRoof = v.y >= 0;

      let rv = 0;
      if (isFront && !isRight) rv = rV.fi;
      else if (isFront && isRight) rv = rV.fd;
      else if (!isFront && !isRight) rv = rV.pi;
      else rv = rV.pd;
      rv = Math.max(0, Math.min(maxR, rv || 0));

      let rx = 0, rz = 0, ry = 0;
      if (isRoof) {
        if (isLiquid && liqH < h - 1) {
          rx = 0; rz = 0; ry = 0;
        } else {
          rx = isRight ? rS.ld : rS.li;
          rz = isFront ? rS.af : rS.ap;
          ry = Math.max(rx, rz);
        }
      } else {
        rx = isRight ? rI.ld : rI.li;
        rz = isFront ? rI.af : rI.ap;
        ry = Math.max(rx, rz);
      }

      rx = Math.max(0, Math.min(maxR, rx || 0));
      rz = Math.max(0, Math.min(maxR, rz || 0));
      ry = Math.max(0, Math.min(maxR, ry || 0));

      const effRx = Math.max(rx, rv);
      const effRz = Math.max(rz, rv);
      const effRy = ry;

      if (effRx > 0 || effRy > 0 || effRz > 0) {
        const halfX = w / 2 - effRx;
        const halfZ = l / 2 - effRz;
        const halfY = h / 2 - effRy;

        const cx = Math.max(-halfX, Math.min(halfX, v.x));
        const cy = Math.max(-halfY, Math.min(halfY, v.y));
        const cz = Math.max(-halfZ, Math.min(halfZ, v.z));

        const dx = v.x - cx;
        const dy = v.y - cy;
        const dz = v.z - cz;

        const nx = effRx > 0 ? dx / effRx : 0;
        const ny = effRy > 0 ? dy / effRy : 0;
        const nz = effRz > 0 ? dz / effRz : 0;
        const d = Math.sqrt(nx * nx + ny * ny + nz * nz);

        if (d > 0.001) {
          if (effRx > 0) v.x = cx + (nx / d) * effRx;
          if (effRy > 0) v.y = cy + (ny / d) * effRy;
          if (effRz > 0) v.z = cz + (nz / d) * effRz;
        }
      }

      // Texturas y hendiduras estructurales de estanque plástico
      if (tCfg && tCfg.hasRecovecos) {
        const depthScale = (Number(tCfg.texturaLevel) || 50) / 50;

        // 1. Canales para las 2 Cinchas
        const z1 = -l * 0.26;
        const z2 = l * 0.26;
        const strapHalfW = 46;
        const strapDepth = (Number(tCfg.cinchasDepth) || 24) * depthScale;

        const distZ1 = Math.abs(v.z - z1);
        const distZ2 = Math.abs(v.z - z2);
        const minDistZ = Math.min(distZ1, distZ2);

        if (minDistZ < strapHalfW) {
          const factor = Math.cos((minDistZ / strapHalfW) * (Math.PI / 2));
          const indent = factor * factor * strapDepth;

          if (v.x > w * 0.18) {
            v.x = Math.max(0, v.x - indent);
          } else if (v.x < -w * 0.18) {
            v.x = Math.min(0, v.x + indent);
          }

          if (v.y > h * 0.18) {
            v.y = Math.max(0, v.y - indent * 0.55);
          } else if (v.y < -h * 0.18) {
            v.y = Math.min(0, v.y + indent * 0.55);
          }
        }

        // 2. Nicho / Boca de carga
        const isFrontWall = v.x > w * 0.22;
        const isTopRoof = v.y > h * 0.18;
        const isCenterZ = Math.abs(v.z) < (l * 0.18);

        if (isFrontWall && isTopRoof && isCenterZ) {
          const zNorm = Math.abs(v.z) / (l * 0.18);
          const yNorm = Math.max(0, (v.y - h * 0.18) / (h * 0.32));
          const neckIndent = (1 - zNorm) * Math.min(1, yNorm) * 28 * depthScale;
          v.x = Math.max(0, v.x - neckIndent);

          if (v.y > h * 0.32) {
            v.y = Math.max(0, v.y - (1 - zNorm) * 18 * depthScale);
          }
        }

        // 3. Paneles estructurales
        if (v.x > w * 0.30) {
          if (Math.abs(v.z) < l * 0.18 && v.y > -h * 0.32 && v.y < h * 0.10) {
            const pz = Math.cos((Math.abs(v.z) / (l * 0.18)) * (Math.PI / 2));
            const py = Math.cos(((v.y + h * 0.11) / (h * 0.21)) * (Math.PI / 2));
            const centerIndent = pz * py * 14 * depthScale;
            v.x = Math.max(0, v.x - centerIndent);
          }

          const yDistMid = Math.abs(v.y);
          const ribSpan = h * 0.12;
          if (yDistMid < ribSpan) {
            const ribFactor = Math.cos((yDistMid / ribSpan) * (Math.PI / 2));
            const ribIndent = ribFactor * ribFactor * 8 * depthScale;
            v.x = Math.max(0, v.x - ribIndent);
          }
        }

        // 4. Chaflán de Chasis
        if (tCfg.recovecoEnabled !== false) {
          const recW = Math.min(w * 0.75, Math.max(0, Number(tCfg.recovecoWidth) || 0));
          const recH = Math.min(h * 0.85, Math.max(0, Number(tCfg.recovecoHeight) || 0));
          const stepW = Math.round(recW * 0.22);
          const isLeft = tCfg.recovecoSide !== 'bottom_right';
          const curY = isLiquid ? (v.y + liqH / 2) : (v.y + h / 2);

          if (recW > 0 && recH > 0 && curY < recH) {
            const u = Math.max(0, Math.min(1, curY / recH));
            const cutOffset = recW * (1 - u) + stepW * u;

            if (isLeft && v.x < 0) {
              const tx = (v.x - (-w / 2)) / (w / 2);
              if (tx >= 0 && tx <= 1) {
                v.x += cutOffset * Math.pow(1 - tx, 1.25);
              }
            } else if (!isLeft && v.x > 0) {
              const tx = (w / 2 - v.x) / (w / 2);
              if (tx >= 0 && tx <= 1) {
                v.x -= cutOffset * Math.pow(1 - tx, 1.25);
              }
            }
          }
        }
      }

      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geom.translate(0, h / 2, 0);
    geom.computeVertexNormals();
    return geom;
  }

  function buildSingleTank3D(tCfg, eff, levelMm, isTankActive) {
    const group = new THREE.Group();
    const isCyl = tCfg.type === 'cylinder_horizontal';
    const isPlastic = !isCyl && Boolean(tCfg.hasRecovecos);
    const isSolid = state.view3DShading !== 'xray';
    const rotomoldTex = getRotomoldTexture();
    const plasticBumpScale = (0.35 + ((Number(tCfg.texturaLevel) || 50) - 10) * (1.4 / 80));

    const L = Math.max(10, eff.L);
    const W = Math.max(10, eff.W);
    const H = Math.max(10, eff.H);

    let tankGeom;
    if (isCyl) {
      const radius = H / 2;
      tankGeom = create3DCylinderTankGeometry(radius, L, 64);
    } else {
      const rInf = {
        li: Math.min(Number(tCfg.r_inf_li) || 0, W / 2 - 1, H / 2 - 1),
        ld: Math.min(Number(tCfg.r_inf_ld) || 0, W / 2 - 1, H / 2 - 1),
        af: Math.min(Number(tCfg.r_inf_af) || 0, L / 2 - 1, H / 2 - 1),
        ap: Math.min(Number(tCfg.r_inf_ap) || 0, L / 2 - 1, H / 2 - 1)
      };
      const rSup = {
        li: Math.min(Number(tCfg.r_sup_li) || 0, W / 2 - 1, H / 2 - 1),
        ld: Math.min(Number(tCfg.r_sup_ld) || 0, W / 2 - 1, H / 2 - 1),
        af: Math.min(Number(tCfg.r_sup_af) || 0, L / 2 - 1, H / 2 - 1),
        ap: Math.min(Number(tCfg.r_sup_ap) || 0, L / 2 - 1, H / 2 - 1)
      };
      const rvGlobal = Number(tCfg.r_vert) || 0;
      const rVerts = {
        fi: Math.min(Number(tCfg.r_vert_fi) || rvGlobal, W / 2 - 1, L / 2 - 1),
        fd: Math.min(Number(tCfg.r_vert_fd) || rvGlobal, W / 2 - 1, L / 2 - 1),
        pi: Math.min(Number(tCfg.r_vert_pi) || rvGlobal, W / 2 - 1, L / 2 - 1),
        pd: Math.min(Number(tCfg.r_vert_pd) || rvGlobal, W / 2 - 1, L / 2 - 1)
      };
      tankGeom = create3DTankGeometry(W, H, L, rInf, rSup, rVerts, 44, false, H, tCfg);
    }

    let tankMat;
    if (isPlastic) {
      if (isSolid) {
        tankMat = new THREE.MeshPhysicalMaterial({
          color: isTankActive ? 0x1f2125 : 0x334155,
          metalness: 0.04,
          roughness: 0.74,
          bumpMap: rotomoldTex,
          bumpScale: plasticBumpScale,
          roughnessMap: rotomoldTex,
          clearcoat: 0.14,
          clearcoatRoughness: 0.55,
          transparent: false,
          opacity: 1.0,
          depthWrite: true,
          side: THREE.DoubleSide
        });
      } else {
        tankMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          metalness: 0.1,
          roughness: 0.35,
          bumpMap: rotomoldTex,
          bumpScale: plasticBumpScale * 0.35,
          transparent: true,
          opacity: isTankActive ? 0.40 : 0.25,
          depthWrite: false,
          side: THREE.DoubleSide
        });
      }
    } else {
      if (isSolid) {
        tankMat = new THREE.MeshStandardMaterial({
          color: isTankActive ? (isCyl ? 0xa8b8c8 : 0x94a3b8) : 0x64748b,
          metalness: 0.82,
          roughness: 0.22,
          transparent: false,
          opacity: 1.0,
          depthWrite: true,
          side: THREE.DoubleSide
        });
      } else {
        tankMat = new THREE.MeshPhysicalMaterial({
          color: isCyl ? 0x38bdf8 : 0x64748b,
          metalness: 0.5,
          roughness: 0.2,
          transparent: true,
          opacity: isTankActive ? 0.38 : 0.22,
          depthWrite: false,
          side: THREE.DoubleSide
        });
      }
    }

    const tankMesh = new THREE.Mesh(tankGeom, tankMat);
    group.add(tankMesh);

    if (state.show3DWireframe) {
      const edgesGeom = new THREE.EdgesGeometry(tankGeom, isCyl ? 20 : 35);
      const edgesMat = new THREE.LineBasicMaterial({
        color: isTankActive ? 0x38bdf8 : 0x475569,
        linewidth: 1.0,
        transparent: true,
        opacity: isTankActive ? 0.65 : 0.35
      });
      const tankEdges = new THREE.LineSegments(edgesGeom, edgesMat);
      group.add(tankEdges);
    }

    // Líquido Diésel Ámbar
    const curLevel = Math.max(0, Math.min(H, levelMm));
    if (curLevel > 1 && (!isSolid || !isPlastic)) {
      let liqGeom = null;
      if (isCyl) {
        liqGeom = create3DCylinderLiquidGeometry(H / 2, L, curLevel);
      } else {
        const rInf = {
          li: Math.min(Number(tCfg.r_inf_li) || 0, W / 2 - 1, H / 2 - 1),
          ld: Math.min(Number(tCfg.r_inf_ld) || 0, W / 2 - 1, H / 2 - 1),
          af: Math.min(Number(tCfg.r_inf_af) || 0, L / 2 - 1, H / 2 - 1),
          ap: Math.min(Number(tCfg.r_inf_ap) || 0, L / 2 - 1, H / 2 - 1)
        };
        const rSup = {
          li: Math.min(Number(tCfg.r_sup_li) || 0, W / 2 - 1, H / 2 - 1),
          ld: Math.min(Number(tCfg.r_sup_ld) || 0, W / 2 - 1, H / 2 - 1),
          af: Math.min(Number(tCfg.r_sup_af) || 0, L / 2 - 1, H / 2 - 1),
          ap: Math.min(Number(tCfg.r_sup_ap) || 0, L / 2 - 1, H / 2 - 1)
        };
        const rvGlobal = Number(tCfg.r_vert) || 0;
        const rVerts = {
          fi: Math.min(Number(tCfg.r_vert_fi) || rvGlobal, W / 2 - 1, L / 2 - 1),
          fd: Math.min(Number(tCfg.r_vert_fd) || rvGlobal, W / 2 - 1, L / 2 - 1),
          pi: Math.min(Number(tCfg.r_vert_pi) || rvGlobal, W / 2 - 1, L / 2 - 1),
          pd: Math.min(Number(tCfg.r_vert_pd) || rvGlobal, W / 2 - 1, L / 2 - 1)
        };
        liqGeom = create3DTankGeometry(W - 4, curLevel, L - 4, rInf, rSup, rVerts, 32, true, curLevel, tCfg);
      }

      if (liqGeom) {
        const liqMat = new THREE.MeshStandardMaterial({
          color: 0xd97706,
          roughness: 0.15,
          metalness: 0.12,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide
        });
        const liquidMesh = new THREE.Mesh(liqGeom, liqMat);
        group.add(liquidMesh);
      }
    }

    // Sonda y sensor AoooG
    const probeGroup = new THREE.Group();
    if (!isSolid || !isPlastic) {
      const rodGeom = new THREE.CylinderGeometry(3, 3, H + 10, 16);
      const rodMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1 });
      const rodMesh = new THREE.Mesh(rodGeom, rodMat);
      rodMesh.position.set(0, H / 2, 0);
      probeGroup.add(rodMesh);
    }
    const headGeom = new THREE.CylinderGeometry(14, 14, 28, 24);
    const headMat = new THREE.MeshStandardMaterial({ color: isTankActive ? 0x0284c7 : 0x0f172a, metalness: 0.8, roughness: 0.2 });
    const headMesh = new THREE.Mesh(headGeom, headMat);
    headMesh.position.set(0, H + 14, 0);
    probeGroup.add(headMesh);

    const ringGeom = new THREE.TorusGeometry(13, 1.5, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: isTankActive ? 0x38bdf8 : 0x64748b });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(0, H + 20, 0);
    probeGroup.add(ringMesh);
    group.add(probeGroup);

    // Cinchas para plástico
    if (isPlastic) {
      const strapsGroup = new THREE.Group();
      const strapMat = new THREE.MeshStandardMaterial({
        color: 0x181a1d,
        metalness: 0.85,
        roughness: 0.32
      });
      const strapWidth = 46;
      const strapThick = 4.5;
      const zOffset = L * 0.26;

      const rInf = {
        li: Math.min(Number(tCfg.r_inf_li) || 0, W / 2 - 1, H / 2 - 1),
        ld: Math.min(Number(tCfg.r_inf_ld) || 0, W / 2 - 1, H / 2 - 1)
      };
      const rSup = {
        li: Math.min(Number(tCfg.r_sup_li) || 0, W / 2 - 1, H / 2 - 1),
        ld: Math.min(Number(tCfg.r_sup_ld) || 0, W / 2 - 1, H / 2 - 1)
      };
      const rI = Math.min(W / 2 - 2, H / 2 - 2, (rInf.li + rInf.ld) / 2 || 60);
      const rS = Math.min(W / 2 - 2, H / 2 - 2, (rSup.li + rSup.ld) / 2 || 50);

      function addRoundedRect(path, x, y, width, height, ri, rs) {
        path.moveTo(x - width / 2 + ri, y);
        path.lineTo(x + width / 2 - ri, y);
        path.absarc(x + width / 2 - ri, y + ri, ri, -Math.PI / 2, 0, false);
        path.lineTo(x + width / 2, y + height - rs);
        path.absarc(x + width / 2 - rs, y + height - rs, rs, 0, Math.PI / 2, false);
        path.lineTo(x - width / 2 + rs, y + height);
        path.absarc(x - width / 2 + rs, y + height - rs, rs, Math.PI / 2, Math.PI, false);
        path.lineTo(x - width / 2, y + ri);
        path.absarc(x - width / 2 + ri, y + ri, ri, Math.PI, Math.PI * 1.5, false);
      }

      const strapShape = new THREE.Shape();
      addRoundedRect(strapShape, 0, -strapThick, W + strapThick * 2, H + strapThick * 2, rI + strapThick, rS + strapThick);
      const strapHole = new THREE.Path();
      addRoundedRect(strapHole, 0, 0, W, H, rI, rS);
      strapShape.holes.push(strapHole);

      const strapGeom = new THREE.ExtrudeGeometry(strapShape, { depth: strapWidth, bevelEnabled: false, curveSegments: 16 });
      strapGeom.translate(0, 0, -strapWidth / 2);

      [-zOffset, zOffset].forEach(zPos => {
        const mesh = new THREE.Mesh(strapGeom, strapMat);
        mesh.position.set(0, 0, zPos);
        strapsGroup.add(mesh);
      });
      group.add(strapsGroup);
    }

    return group;
  }

  function updateThreeTank() {
    if (!threeScene || !window.THREE) return;

    if (threeTankGroup) {
      threeScene.remove(threeTankGroup);
      threeTankGroup.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
      });
      threeTankGroup = null;
    }
    if (threeGrid) {
      threeScene.remove(threeGrid);
      threeGrid.geometry.dispose();
      threeGrid = null;
    }

    threeTankGroup = new THREE.Group();

    if (state.isDualTank) {
      const eff1 = getEffectiveDimensions(state.tank);
      const eff2 = getEffectiveDimensions(state.tank2);
      const gap = 160;
      const posX1 = -(eff1.W / 2 + gap / 2);
      const posX2 = +(eff2.W / 2 + gap / 2);

      const lvl1 = state.currentLevelMm1 != null ? state.currentLevelMm1 : state.currentLevelMm;
      const lvl2 = state.currentLevelMm2 != null ? state.currentLevelMm2 : state.currentLevelMm;

      const group1 = buildSingleTank3D(state.tank, eff1, lvl1, state.activeTank === 1);
      group1.position.set(posX1, 0, 0);
      threeTankGroup.add(group1);

      const group2 = buildSingleTank3D(state.tank2, eff2, lvl2, state.activeTank === 2);
      group2.position.set(posX2, 0, 0);
      threeTankGroup.add(group2);

      const maxDim = Math.max(eff1.L, eff2.L, eff1.W + eff2.W + gap, eff1.H, eff2.H);
      threeGrid = new THREE.GridHelper(maxDim * 2.2, 24, 0x334155, 0x1e293b);
      threeGrid.position.set(0, -1, 0);
      threeScene.add(threeGrid);

      threeScene.add(threeTankGroup);

      if (threeControls) {
        const midH = Math.max(eff1.H, eff2.H) / 2;
        threeControls.target.set(0, midH, 0);
        const camDist = maxDim * 1.8;
        threeCamera.position.set(camDist * 0.75, midH + camDist * 0.45, camDist * 0.95);
        threeControls.update();
      }
    } else {
      const activeCfg = getActiveTank();
      const eff = getEffectiveDimensions(activeCfg);
      const group = buildSingleTank3D(activeCfg, eff, state.currentLevelMm, true);
      threeTankGroup.add(group);

      const maxDim = Math.max(eff.L, eff.W, eff.H);
      threeGrid = new THREE.GridHelper(maxDim * 2.2, 20, 0x334155, 0x1e293b);
      threeGrid.position.set(0, -1, 0);
      threeScene.add(threeGrid);

      threeScene.add(threeTankGroup);

      if (threeControls) {
        threeControls.target.set(0, eff.H / 2, 0);
        const camDist = maxDim * 2.0;
        threeCamera.position.set(camDist * 0.85, eff.H + camDist * 0.45, camDist * 0.85);
        threeControls.update();
      }
    }
  }

  // ==========================================================================
  // PROTOCOLO Y CONTROLADOR WEB BLUETOOTH (BLE) PARA SENSORES AOOG / AG-BFLS
  // ==========================================================================

  const AoooGProtocol = {
    SERVICE_UUID: '0000fff0-1212-efde-1523-785feabcd123',
    CHAR_WRITE_UUID: '0000fff1-1212-efde-1523-785feabcd123',
    CHAR_NOTIFY_UUID: '0000fff2-1212-efde-1523-785feabcd123',

    crc8(data) {
      let crc = 0;
      for (const byte of data) {
        crc ^= byte & 0xff;
        for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? ((crc >>> 1) ^ 0x8c) : (crc >>> 1);
      }
      return crc & 0xff;
    },

    sensorIdToSN(sensorId) {
      if (!Array.isArray(sensorId) || sensorId.length !== 3 || sensorId.some(v => !Number.isInteger(v) || v < 0 || v > 255)) {
        return null;
      }
      return ((sensorId[0] & 0xff) << 16) | ((sensorId[1] & 0xff) << 8) | (sensorId[2] & 0xff);
    },

    snToSensorId(input) {
      if (input === null || input === undefined) return null;
      const str = String(input).trim().replace(/^(SN:?|ID:?|S\/N:?)\s*/i, '');
      if (!str) return null;

      // 1. Formato con separadores explícitos (ej. "0C:52:02", "0C-52-02", "78:24:15")
      if (/^([0-9a-fA-F]{1,2}[-:_\\s]){2}[0-9a-fA-F]{1,2}$/.test(str)) {
        const parts = str.split(/[-:_\\s]+/).map(p => parseInt(p, 16));
        if (parts.length === 3 && parts.every(p => Number.isInteger(p) && p >= 0 && p <= 255)) {
          if (parts[0] === 0 && parts[1] === 0 && parts[2] === 0) return null;
          return parts;
        }
      }

      // 2. Hexadecimal con letras A-F (ej. "0c5202", "0bf04f")
      if (/^[0-9a-fA-F]{6}$/i.test(str) && /[a-fA-F]/.test(str)) {
        const b0 = parseInt(str.slice(0, 2), 16);
        const b1 = parseInt(str.slice(2, 4), 16);
        const b2 = parseInt(str.slice(4, 6), 16);
        if (b0 === 0 && b1 === 0 && b2 === 0) return null;
        return [b0, b1, b2];
      }

      // 3. Número decimal (Serial Number oficial, ej. 807426)
      if (/^\d+$/.test(str)) {
        const num = parseInt(str, 10);
        if (num > 0 && num <= 0xffffff) {
          return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
        }
      }

      // 4. Cadena de 6 dígitos numéricos (ej. si se introducen como hex o dec)
      if (/^[0-9a-fA-F]{6}$/i.test(str)) {
        const num = parseInt(str, 10);
        if (num > 0 && num <= 0xffffff) {
          return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
        }
      }

      return null;
    },

    parseAdvertisement(dataMap) {
      if (!dataMap || typeof dataMap.get !== 'function') return null;
      // Formato AoooG (0xFF43, 15 bytes)
      const aooog = dataMap.get(0xff43);
      if (aooog && (aooog.byteLength === 15 || aooog.length === 15)) {
        const bytes = new Uint8Array(aooog.buffer || aooog, aooog.byteOffset || 0, aooog.byteLength || aooog.length);
        const id = [bytes[0], bytes[1], bytes[2]];
        if (id.some(v => v !== 0)) {
          const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
          const outputMode = bytes[3] >> 4;
          if (outputMode > 2) return null;
          const batteryCode = ((bytes[3] & 0x0f) << 8) | bytes[4];
          const battery = Math.floor(Math.max(0, Math.min(100, ((batteryCode - 500) * 100) / 220)));
          const temperature = Math.round(view.getInt16(5, false) / 8);
          const frequency = view.getFloat32(7, true);
          const output = view.getFloat32(11, true);
          const sn = ((bytes[0] & 0xff) << 16) | ((bytes[1] & 0xff) << 8) | (bytes[2] & 0xff);
          return {
            id,
            sn,
            battery,
            temperature,
            outputMode,
            frequency: Number.isFinite(frequency) && frequency >= 0 ? frequency : null,
            output: Number.isFinite(output) && output >= 0 ? output : null
          };
        }
      }
      // Formato Universal (0xFFFF, 24 bytes)
      const universal = dataMap.get(0xffff);
      if (universal && (universal.byteLength === 24 || universal.length === 24)) {
        const bytes = new Uint8Array(universal.buffer || universal, universal.byteOffset || 0, universal.byteLength || universal.length);
        if (bytes[0] === 0x3f && bytes[1] === 0x36 && bytes[2] === 0xb4 && bytes[5] === 0x5b && bytes[13] === 0x01) {
          const id = [bytes[6], bytes[7], bytes[8]];
          if (id.some(v => v !== 0)) {
            const frequency = (bytes[14] << 8) | bytes[15];
            const emptyFrequency = (bytes[18] << 8) | bytes[19];
            const output = (bytes[20] << 8) | bytes[21];
            const temperature = bytes[22] - 40;
            const battery = Math.max(0, Math.min(100, bytes[23]));
            const sn = ((bytes[6] & 0xff) << 16) | ((bytes[7] & 0xff) << 8) | (bytes[8] & 0xff);
            return {
              id,
              sn,
              battery,
              temperature,
              frequency,
              emptyFrequency,
              output
            };
          }
        }
      }
      return null;
    },

    buildFrame(sensorId, cmd, payload = []) {
      if (!Array.isArray(sensorId) || sensorId.length !== 3 || sensorId.some(v => !Number.isInteger(v) || v < 0 || v > 255)) {
        throw new Error('ID BLE del sensor inválido; se requieren 3 bytes de anuncio.');
      }
      if (!Number.isInteger(cmd) || cmd < 0 || cmd > 255 || payload.length > 250 || payload.some(v => !Number.isInteger(v) || v < 0 || v > 255)) {
        throw new Error('Comando o payload BLE fuera de rango.');
      }
      const length = 5 + payload.length;
      const body = [length, ...sensorId, cmd, ...payload];
      return Uint8Array.from([0x0c, ...body, this.crc8(body)]);
    },

    parseFrame(data) {
      if (!data || data.length < 7 || data[0] !== 0x0c || data[1] !== data.length - 2) return null;
      if (this.crc8(data.subarray(1, data.length - 1)) !== data[data.length - 1]) return null;
      return {
        sensorId: [data[2], data[3], data[4]],
        cmd: data[5],
        payload: data.subarray(6, data.length - 1)
      };
    },

    validateCommandPayload(command, payload) {
      if ((!Array.isArray(payload) && !(payload instanceof Uint8Array)) ||
          Array.from(payload).some(byte => !Number.isInteger(byte) || byte < 0 || byte > 255)) throw new Error('Payload BLE inválido.');
      const oneByte = (min, max) => payload.length === 1 && payload[0] >= min && payload[0] <= max;
      switch (command) {
        case 0x01: case 0x02: case 0x05: case 0x0b: case 0x0d:
        case 0x10: case 0x11: case 0x14: case 0x1a: case 0x1b:
        case 0x20: case 0x21: case 0x26:
          if (payload.length !== 0) throw new Error('El comando 0x' + command.toString(16) + ' no admite payload.');
          break;
        case 0x04:
          if (!oneByte(1, 255)) throw new Error('0x04 requiere intervalo de 1 a 255 segundos.');
          break;
        case 0x0a:
          if (payload.length !== 1 || ![-40,-20,-16,-12,-8,-4,0,3,4].includes(payload[0] > 127 ? payload[0] - 256 : payload[0])) throw new Error('0x0A requiere una potencia TX permitida.');
          break;
        case 0x0c:
          if (!oneByte(0, 1)) throw new Error('0x0C admite solo 00 o 01.');
          break;
        case 0x12:
          if (payload.length !== 8) throw new Error('0x12 requiere exactamente 8 bytes de credencial.');
          break;
        case 0x15:
          if (payload.length !== 1 || payload[0] < 0 || payload[0] > 90 || payload[0] % 10 !== 0) throw new Error('0x15 requiere índice 0,10,...,90.');
          break;
        case 0x16:
          if (payload.length !== 81 || payload[0] < 0 || payload[0] > 90 || payload[0] % 10 !== 0) throw new Error('0x16 requiere índice 0,10,...,90 y exactamente 80 bytes de tabla.');
          break;
        case 0x19:
          if (!oneByte(0, 2)) throw new Error('0x19 admite modo 00, 01 o 02.');
          break;
        case 0x22:
          if (!oneByte(0, 1)) throw new Error('0x22 admite protocolo 00 o 01.');
          break;
        default:
          throw new Error('Comando 0x' + command.toString(16).padStart(2, '0') + ' no documentado en el perfil público.');
      }
      return true;
    },

    parseCurrentData(payload) {
      if (!payload || payload.length !== 22) throw new Error('La respuesta 0x14 debe contener 22 bytes.');
      const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const batteryCode = view.getUint16(0, false);
      const temperature = view.getInt16(2, false) / 8;
      const fullFrequency = view.getFloat32(6, true);
      const emptyFrequency = view.getFloat32(10, true);
      const frequency = view.getFloat32(14, true);
      const output = view.getFloat32(18, true);
      if (payload[5] !== 0 || ![temperature, fullFrequency, emptyFrequency, frequency, output].every(Number.isFinite) ||
          temperature < -40 || temperature > 125 ||
          [fullFrequency, emptyFrequency, frequency, output].some(v => v < 0)) {
        throw new Error('La respuesta 0x14 contiene valores fuera de rango.');
      }
      return {
        batteryCode,
        battery: Math.floor(Math.max(0, Math.min(100, ((batteryCode - 500) * 100) / 220))),
        temperature, fullFrequency, emptyFrequency, frequency, output,
        legacyVersionCode: payload[4]
      };
    },

    parseParameters(payload) {
      if (!payload || payload.length !== 13) throw new Error('La respuesta 0x0D debe contener 13 bytes.');
      const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const emptyFrequency = view.getFloat32(4, true);
      const fullFrequency = view.getFloat32(8, true);
      const outputMode = payload[12];
      if (![emptyFrequency, fullFrequency].every(Number.isFinite) ||
          emptyFrequency < 0 || fullFrequency < 0 || ![0, 1, 2].includes(outputMode)) {
        throw new Error('Los parámetros 0x0D contienen valores inválidos.');
      }
      return {
        broadcastInterval: payload[0],
        continueAfterRestart: payload[2] === 1,
        transmitPower: view.getInt8(3),
        emptyFrequency, fullFrequency, outputMode
      };
    },

    parseCalibrationCoordinate(payload) {
      if (!payload || payload.length !== 4) throw new Error('La respuesta 0x1B debe contener 4 bytes.');
      const value = new DataView(payload.buffer, payload.byteOffset, payload.byteLength).getFloat32(0, true);
      if (!Number.isFinite(value) || value < 0 || value > 5000) throw new Error('Coordenada 0x1B fuera de rango.');
      return value;
    },

    parseFirmwareVersion(payload) {
      if (!payload || payload.length !== 2) throw new Error('La respuesta 0x26 debe contener 2 bytes.');
      return payload[0] + '.' + payload[1];
    },

    parseBleAddress(payload) {
      if (!payload || payload.length !== 6) throw new Error('La respuesta 0x20 debe contener 6 bytes.');
      return Array.from(payload).reverse().map(v => v.toString(16).padStart(2, '0').toUpperCase()).join(':');
    },

    parseAdvertisingProtocol(payload) {
      if (!payload || payload.length !== 1 || ![0, 1].includes(payload[0])) throw new Error('Respuesta 0x21 inválida.');
      return payload[0];
    },

    rowToBytes(volumeL, levelMm, fixVal) {
      const volume = Number(volumeL), level = Number(levelMm), fix = Number(fixVal);
      if (!Number.isFinite(volume) || volume < 0 || volume > 1000000 || !Number.isInteger(level) || level < 0 || level > 65535 ||
          !Number.isInteger(fix) || fix < 0 || fix > 5000) throw new Error('Registro de calibración fuera de rango.');
      const bytes = new Uint8Array(8);
      const view = new DataView(bytes.buffer);
      view.setFloat32(0, volume, true);
      view.setUint16(4, level, true);
      view.setUint16(6, fix, true);
      return bytes;
    }
  };

  const bleState = {
    device: null, server: null, charWrite: null, charNotify: null,
    sensorId: null, isAuthenticated: false, isConnected: false, isSimulated: false,
    panelOpen: false,
    pollTimer: null, pendingCommand: null, emptyFreq: null, fullFreq: null,
    outputMode: null, calibrationTable: null,
    battery: null, temperature: null, currentFreq: null, rssi: null
  };

  function sameSensorId(a, b) {
    return Array.isArray(a) && Array.isArray(b) && a.length === 3 && b.length === 3 && a.every((v, i) => v === b[i]);
  }

  function sendBleCommand(command, payload = [], timeoutMs = 5000) {
    if (!bleState.isConnected || !bleState.charWrite || !bleState.sensorId) return Promise.reject(new Error('No hay conexión BLE válida.'));
    const protectedCommands = new Set([0x01, 0x02, 0x04, 0x0a, 0x0c, 0x10, 0x11, 0x16]);
    if (protectedCommands.has(command) && !bleState.isAuthenticated) {
      return Promise.reject(new Error('El protocolo exige autenticar esta conexión antes del comando 0x' + command.toString(16).padStart(2, '0') + '.'));
    }
    if (bleState.pendingCommand) return Promise.reject(new Error('Hay otro comando BLE esperando respuesta.'));
    try { AoooGProtocol.validateCommandPayload(command, payload); }
    catch (error) { return Promise.reject(error); }
    return new Promise(async (resolve, reject) => {
      const pending = { command, resolve, reject, timer: null };
      pending.timer = setTimeout(() => {
        if (bleState.pendingCommand === pending) bleState.pendingCommand = null;
        reject(new Error('Tiempo de espera agotado para comando 0x' + command.toString(16).padStart(2, '0').toUpperCase() + '.'));
      }, timeoutMs);
      bleState.pendingCommand = pending;
      try {
        const frame = AoooGProtocol.buildFrame(bleState.sensorId, command, payload);
        // Web Bluetooth no expone de forma estándar el ATT MTU negociado.
        // El firmware exige MTU >= 91 para 0x16; si el stack no lo soporta,
        // la escritura GATT fallará y el flujo de backup/rollback lo reportará.
        if (typeof bleState.charWrite.writeValueWithResponse === 'function') await bleState.charWrite.writeValueWithResponse(frame);
        else await bleState.charWrite.writeValue(frame);
      } catch (error) {
        clearTimeout(pending.timer);
        if (bleState.pendingCommand === pending) bleState.pendingCommand = null;
        reject(error);
      }
    });
  }

  function isSuccessAck(response, command) {
    return !!response && response.cmd === command && response.payload.length === 1 && response.payload[0] === 0x00;
  }

  // La credencial se convierte en ocho bytes solo al autenticar; nunca se
  // conserva en estado ni se registra.
  function parseBleCredential(value) {
    const credential = String(value || '').trim();
    if (!/^[0-9a-fA-F]{16}$/.test(credential)) return null;
    return Array.from({ length: 8 }, (_, i) => parseInt(credential.slice(i * 2, i * 2 + 2), 16));
  }

  // Un CRC válido por sí solo no identifica un AG-BFLS. Solo se acepta una
  // trama 0x14 completa y coherente como fuente espontánea de identidad.
  function isValidTelemetryFrame(parsed) {
    if (!parsed || parsed.cmd !== 0x14 || !Array.isArray(parsed.sensorId) ||
        parsed.sensorId.length !== 3 || parsed.sensorId.every(v => v === 0) ||
        !parsed.payload || parsed.payload.length !== 22 || parsed.payload[5] !== 0) return false;
    const view = new DataView(parsed.payload.buffer, parsed.payload.byteOffset, parsed.payload.byteLength);
    const temp = view.getInt16(2, false) / 8;
    const fullFreq = view.getFloat32(6, true);
    const emptyFreq = view.getFloat32(10, true);
    const freq = view.getFloat32(14, true);
    const output = view.getFloat32(18, true);
    return [temp, fullFreq, emptyFreq, freq, output].every(Number.isFinite) &&
      temp >= -40 && temp <= 125 &&
      fullFreq >= 0 && emptyFreq >= 0 && freq >= 0 && output >= 0;
  }

  function extractSensorDataFromAdvertisement(event) {
    if (!event || !event.manufacturerData) return null;
    const res = AoooGProtocol.parseAdvertisement(event.manufacturerData);
    if (res && typeof event.rssi === 'number') {
      res.rssi = event.rssi;
    }
    return res;
  }

  function extractSensorIdFromAdvertisement(event) {
    const data = extractSensorDataFromAdvertisement(event);
    return data ? data.id : null;
  }

  // Web Bluetooth no expone los anuncios en todos los navegadores.
  // Esta escucha es opcional: la conexión GATT no depende de watchAdvertisements().
  function waitForAdvertisedSensorId(device, timeoutMs = 3500) {
    return new Promise(resolve => {
      if (!device || typeof device.watchAdvertisements !== 'function') {
        resolve(null);
        return;
      }
      let settled = false;
      let timer = null;
      const finish = id => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        try { device.removeEventListener('advertisementreceived', onAdvertisement); } catch (_) {}
        try {
          if (typeof device.unwatchAdvertisements === 'function') device.unwatchAdvertisements().catch(() => {});
        } catch (_) {}
        resolve(id || null);
      };
      const onAdvertisement = event => {
        const data = extractSensorDataFromAdvertisement(event);
        if (data && data.id) {
          if (data.battery !== null) bleState.battery = data.battery;
          if (data.temperature !== null) bleState.temperature = data.temperature;
          if (data.frequency !== null) bleState.currentFreq = data.frequency;
          if (data.outputMode !== undefined && data.outputMode !== null) bleState.outputMode = data.outputMode;
          updateBleUI();
          finish(data.id);
        }
      };
      device.addEventListener('advertisementreceived', onAdvertisement);
      timer = setTimeout(() => finish(null), timeoutMs);
      try {
        Promise.resolve(device.watchAdvertisements()).catch(() => finish(null));
      } catch (_) {
        finish(null);
      }
    });
  }

  async function editBleSensorId() {
    if (!bleState.isConnected || !bleState.charWrite) {
      alert('Primero conecta el dispositivo por GATT.');
      return;
    }
    const currentSN = bleState.sensorId ? AoooGProtocol.sensorIdToSN(bleState.sensorId) : '';
    const currentHex = (bleState.sensorId || []).map(v => v.toString(16).padStart(2, '0').toUpperCase()).join(':');
    const input = prompt(
      'Introduce el Número de Serie (SN) o ID real de 3 bytes del sensor:\n\n' +
      '• Número de Serie decimal (de la etiqueta): ej. 807426\n' +
      '• Hexadecimal con separadores: ej. 0C:52:02 o 78:24:15\n\n' +
      'La aplicación lo comprobará inmediatamente con una lectura segura 0x1A:',
      currentSN ? String(currentSN) : currentHex
    );
    if (input === null) return;
    const parsed = AoooGProtocol.snToSensorId(input);
    if (!parsed) {
      alert('ID o Número de Serie inválido. Introduce un número de serie decimal (ej. 807426) o 3 bytes en hex (ej. 0C:52:02).');
      return;
    }
    const previous = bleState.sensorId;
    bleState.sensorId = parsed;
    try {
      bleState.outputMode = await readOutputMode();
      updateBleUI();
      showToast('ID confirmado (SN: ' + AoooGProtocol.sensorIdToSN(parsed) + ') mediante lectura 0x1A del sensor.');
    } catch (error) {
      bleState.sensorId = previous;
      updateBleUI();
      alert('El ID no fue confirmado por el sensor. No se enviaron escrituras. Detalle: ' + error.message);
    }
  }

  function updateBleUI() {
    const panel = document.getElementById('panelBleSensor');
    const badgeLive = document.getElementById('badgeBleLive');
    const badgeAuth = document.getElementById('badgeBleAuth');
    const devName = document.getElementById('bleDeviceName');
    const devInfo = document.getElementById('bleDeviceInfo');
    const btnEditId = document.getElementById('btnBleEditId');
    const lblBtn = document.getElementById('lblBleBtn');
    const btnUpload = document.getElementById('btnTableUploadBle');
    const active = bleState.isConnected || bleState.isSimulated;
    if (panel) panel.style.display = (bleState.panelOpen || active) ? 'block' : 'none';
    if (btnUpload) btnUpload.style.display = active ? 'inline-flex' : 'none';
    if (lblBtn) lblBtn.innerText = active ? 'Sensor Conectado' : 'Conectar Sensor BLE';
    if (btnEditId) btnEditId.style.display = active ? 'inline-block' : 'none';

    if (active) {
      const sn = bleState.sensorId ? AoooGProtocol.sensorIdToSN(bleState.sensorId) : null;
      const hexId = bleState.sensorId ? bleState.sensorId.map(v => v.toString(16).padStart(2, '0').toUpperCase()).join(':') : null;

      if (devName) {
        if (bleState.isSimulated) {
          devName.innerText = 'AOOG_BFLS • SN: 807426 (SIMULADOR)';
        } else if (sn) {
          devName.innerText = 'AG-BFLS • SN: ' + sn;
        } else {
          devName.innerText = bleState.device?.name || 'Sensor AG-BFLS';
        }
      }

      if (devInfo) {
        const parts = [];
        if (sn) parts.push('SN: ' + sn);
        if (hexId) parts.push('HEX: ' + hexId);
        if (bleState.battery !== null && Number.isFinite(bleState.battery)) parts.push('🔋 ' + bleState.battery + '%');
        if (bleState.currentFreq !== null && Number.isFinite(bleState.currentFreq)) parts.push('⚡ ' + bleState.currentFreq.toFixed(1) + ' Hz');
        parts.push(bleState.isSimulated ? 'Demo Activo' : 'GATT Conectado');
        devInfo.innerText = parts.join(' • ');
      }

      if (badgeAuth) {
        badgeAuth.innerText = bleState.isSimulated ? 'DEMO' : (bleState.isAuthenticated ? 'AUTENTICADO' : 'BLOQUEADO');
        badgeAuth.style.background = bleState.isSimulated ? '#e0f2fe' : (bleState.isAuthenticated ? '#dcfce7' : '#fef3c7');
        badgeAuth.style.color = bleState.isSimulated ? '#0369a1' : (bleState.isAuthenticated ? '#166534' : '#92400e');
        badgeAuth.style.border = '1px solid ' + (bleState.isSimulated ? '#bae6fd' : (bleState.isAuthenticated ? '#bbf7d0' : '#fde68a'));
      }
      if (badgeLive) {
        badgeLive.innerText = bleState.isSimulated ? 'SIMULADO' : 'CONECTADO';
        badgeLive.style.background = bleState.isSimulated ? '#e0f2fe' : '#dcfce7';
        badgeLive.style.color = bleState.isSimulated ? '#0369a1' : '#166534';
        badgeLive.style.border = '1px solid ' + (bleState.isSimulated ? '#bae6fd' : '#bbf7d0');
      }
    } else {
      if (devName) devName.innerText = 'Sensor AG-BFLS';
      if (devInfo) devInfo.innerText = 'SN: -- • GATT Desconectado';
      if (badgeAuth) {
        badgeAuth.innerText = 'BLOQUEADO';
        badgeAuth.style.background = '#fef3c7';
        badgeAuth.style.color = '#92400e';
        badgeAuth.style.border = '1px solid #fde68a';
      }
      if (badgeLive) {
        badgeLive.innerText = 'DESCONECTADO';
        badgeLive.style.background = '#f1f5f9';
        badgeLive.style.color = '#64748b';
        badgeLive.style.border = '1px solid #e2e8f0';
      }
    }
  }

  function handleBleNotification(event) {
    const value = event.target.value;
    const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    const parsed = AoooGProtocol.parseFrame(bytes);
    if (!parsed) return;

    // No aprender identidad desde cualquier trama con CRC válido. Un periférico
    // ajeno o una respuesta incompleta no puede fijar el ID de sesión.
    if (!bleState.sensorId && isValidTelemetryFrame(parsed)) {
      bleState.sensorId = parsed.sensorId.slice();
      updateBleUI();
    }

    if (!sameSensorId(parsed.sensorId, bleState.sensorId)) return;

    const pending = bleState.pendingCommand;
    if (pending && parsed.cmd === pending.command) {
      clearTimeout(pending.timer);
      bleState.pendingCommand = null;
      pending.resolve(parsed);
    }

    if (isValidTelemetryFrame(parsed)) {
      const current = AoooGProtocol.parseCurrentData(parsed.payload);
      const { battery, temperature: temp, fullFrequency: fullFreq, emptyFrequency: emptyFreq, frequency: freq, output } = current;
      if ([temp, fullFreq, emptyFreq, freq, output].every(Number.isFinite)) {
        bleState.battery = battery;
        bleState.temperature = temp;
        bleState.currentFreq = freq;
        bleState.emptyFreq = emptyFreq;
        bleState.fullFreq = fullFreq;
        setText('bleLiveLevel', bleState.outputMode === 1 ? output.toFixed(0) + ' mm' : '-- mm');
        const outputLabel = bleState.outputMode === 0 ? (output / 100).toFixed(2) + ' %' :
          (bleState.outputMode === 1 ? '-- (salida en mm)' :
            (bleState.outputMode === 2 ? output.toFixed(1) + ' L' : output.toFixed(1) + ' (modo no leído)'));
        setText('bleLiveVolume', outputLabel);
        setText('bleLiveFreq', freq.toFixed(1) + ' Hz');
        setText('bleLiveBatteryTemp', battery.toFixed(0) + '% • ' + temp.toFixed(1) + '°C');
        updateBleUI();
      }
    }
  }

  // Búsqueda principal abierta: algunos AG-BFLS no exponen manufacturerData
  // antes del emparejamiento. La identidad se confirma después por GATT/SN y 0x1A.
  async function connectBleSensorTargeted() {
    return connectBleSensor();
  }

  async function connectBleSensor() {
    if (!window.isSecureContext) {
      alert(
        'Bluetooth web requiere un contexto seguro HTTPS.\n\n' +
        'Si estás en tu celular, asegúrate de ingresar mediante el enlace seguro:\n' +
        'https://aaronriquelme1001-pixel.github.io/calculadora/'
      );
      return;
    }
    if (!navigator.bluetooth || typeof navigator.bluetooth.requestDevice !== 'function') {
      const ua = navigator.userAgent || '';
      const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
      const isInApp = /FBAN|FBAV|Instagram|WhatsApp|Line|Twitter|Telegram/i.test(ua);
      
      if (isIOS) {
        alert(
          'Bluetooth no disponible en este dispositivo (iOS/Apple):\n\n' +
          'Apple no permite Web Bluetooth en ningún navegador web de iPhone o iPad (Safari, Chrome iOS, etc.).\n\n' +
          'Opciones recomendadas:\n' +
          '1. Conectar desde una PC con Google Chrome o Microsoft Edge.\n' +
          '2. Conectar desde un teléfono Android usando Google Chrome.\n' +
          '3. En iPhone, usar un navegador con soporte BLE como Bluefy, o la app oficial.'
        );
      } else if (isInApp) {
        alert(
          'Navegador interno de aplicación detectado:\n\n' +
          'Estás viendo la página dentro de WhatsApp u otra app, la cual bloquea el acceso a Bluetooth.\n\n' +
          'Solución:\n' +
          'Toca los tres puntos (⋮) o el icono de compartir en la esquina y selecciona "Abrir en Chrome" o "Abrir en el navegador del sistema".'
        );
      } else {
        alert(
          'Este navegador no ofrece soporte para Web Bluetooth.\n\n' +
          'En teléfonos móviles Android:\n' +
          '• Abre la página directamente en la aplicación Google Chrome oficial.\n' +
          '• Comprueba que el Bluetooth y la Ubicación (GPS) estén activados en los ajustes del teléfono.\n' +
          '• En PC: Usa Chrome o Edge actualizado.'
        );
      }
      return;
    }

    let stage = 'chooser';
    try {
      // No filtrar por nombre, UUID anunciado ni manufacturerData: el AG-BFLS
      // puede no publicar esos campos en el anuncio. El usuario elige el equipo.
      // optionalServices autoriza después la consulta del servicio GATT propietario.
      const device = bleState.targetDevice || await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [AoooGProtocol.SERVICE_UUID]
      });
      bleState.targetDevice = null;
      bleState.device = device;
      device.addEventListener('gattserverdisconnected', disconnectBleSensor);

      // Escuchar anuncios en paralelo con GATT. Es una fuente opcional del ID,
      // nunca un requisito de descubrimiento ni de conexión.
      const advertisedIdPromise = waitForAdvertisedSensorId(device, 3500);

      stage = 'gatt';
      let server = null;
      let lastGattErr = null;
      // Reintentos automáticos para mitigar la latencia de negociación BLE en Windows
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          server = await device.gatt.connect();
          if (server && server.connected) break;
        } catch (err) {
          lastGattErr = err;
          console.warn(`Intento ${attempt}/3 de conexión GATT falló:`, err && err.message ? err.message : err);
          if (attempt < 3) {
            await new Promise(r => setTimeout(r, 800));
          }
        }
      }
      if (!server || !server.connected) {
        throw lastGattErr || new Error('Connection attempt failed.');
      }
      bleState.server = server;

      let service = null;
      try {
        service = await server.getPrimaryService(AoooGProtocol.SERVICE_UUID);
      } catch (err) {
        console.warn('Servicio primario 128-bit no resuelto, probando 16-bit 0xFFF0:', err.message);
        try {
          service = await server.getPrimaryService(0xfff0);
        } catch (err2) {
          throw new Error('No se encontró el servicio GATT FFF0 del sensor: ' + err.message);
        }
      }

      try {
        bleState.charWrite = await service.getCharacteristic(AoooGProtocol.CHAR_WRITE_UUID);
      } catch (e) {
        bleState.charWrite = await service.getCharacteristic(0xfff1);
      }
      try {
        bleState.charNotify = await service.getCharacteristic(AoooGProtocol.CHAR_NOTIFY_UUID);
      } catch (e) {
        bleState.charNotify = await service.getCharacteristic(0xfff2);
      }
      await bleState.charNotify.startNotifications();
      bleState.charNotify.addEventListener('characteristicvaluechanged', handleBleNotification);

      bleState.isConnected = true;
      bleState.isSimulated = false;
      bleState.isAuthenticated = false;
      bleState.sensorId = null;
      updateBleUI();

      // Algunos firmwares envían telemetría espontánea al activar notifications.
      // Solo una trama 0x14 completa y coherente puede establecer el ID de sesión.
      const advertisedId = await advertisedIdPromise;
      if (!bleState.sensorId && advertisedId) bleState.sensorId = advertisedId;

      // Esperar brevemente (hasta 2.5s) a que el sensor emita su primera trama espontánea de telemetría
      // para capturar el Número de Serie (SN) automáticamente desde el hardware sin intervención manual.
      if (!bleState.sensorId) {
        const startWait = Date.now();
        while (!bleState.sensorId && (Date.now() - startWait) < 2500) {
          await new Promise(r => setTimeout(r, 200));
        }
      }

      // No inferir el ID del nombre Bluetooth y no usar IDs de ejemplo.
      if (!bleState.sensorId) {
        const manual = prompt(
          'GATT conectado, pero el navegador no expuso el ID del anuncio.\n\n' +
          'Introduce el Número de Serie (SN) o ID real válido de 3 bytes indicado en la etiqueta del sensor.\n' +
          'Formatos admitidos:\n' +
          '• Número de Serie decimal (SN): ej. 807426\n' +
          '• Hexadecimal con separador: ej. 0C:52:02 o 78:24:15\n\n' +
          'No uses un ID de ejemplo. La aplicación lo comprobará con una lectura segura 0x1A.',
          ''
        );
        if (manual === null) throw new Error('Identificación cancelada por el usuario.');
        const parsed = AoooGProtocol.snToSensorId(manual);
        if (!parsed) {
          throw new Error('No se proporcionó un ID real válido de seis caracteres hexadecimales.');
        }
        bleState.sensorId = parsed;
      }

      // Prueba de identidad de solo lectura: el sensor debe responder al ID elegido
      // con un modo de salida válido. Sin confirmación, desconectar y no operar.
      bleState.outputMode = await readOutputMode();
      if (![0, 1, 2].includes(bleState.outputMode)) {
        throw new Error('El dispositivo GATT no confirmó el ID como sensor AG-BFLS (lectura 0x1A inválida).');
      }

      updateBleUI();
      if (bleState.pollTimer) clearInterval(bleState.pollTimer);
      bleState.pollTimer = setInterval(async () => {
        if (!bleState.isConnected || bleState.pendingCommand || !bleState.sensorId) return;
        try { await sendBleCommand(0x14, [], 4000); }
        catch (error) { console.warn('Telemetría BLE:', error.message); }
      }, 2500);

      const snDisp = AoooGProtocol.sensorIdToSN(bleState.sensorId);
      showToast('Sensor identificado y conectado: SN ' + snDisp + ' (' + (device.name || 'AG-BFLS') + ')');
    } catch (error) {
      await disconnectBleSensor();
      if (error.name === 'NotFoundError' && stage === 'chooser') {
        alert(
          'El selector Bluetooth no devolvió dispositivos.\n\n' +
          'Comprueba que el sensor esté encendido y anunciando BLE, que no esté conectado simultáneamente a Fuel Master en otro teléfono, ' +
          'que Windows tenga Bluetooth LE activo y que el navegador tenga permiso para usarlo. ' +
          'Prueba Chrome/Edge actualizado y vuelve a buscar.'
        );
      } else if (error.name === 'AbortError') {
        console.info('Selección BLE cancelada por el usuario.');
      } else {
        const msg = error && error.message ? error.message : String(error);
        if (msg.includes('Connection attempt failed') || msg.includes('Connection Error')) {
          alert(
            'No se pudo enlazar con el sensor BLE (Fallo en conexión GATT):\n\n' +
            '• CAUSA PRINCIPAL EN TERRENO:\n' +
            'El sensor ya está conectado a otro equipo (por ejemplo, a tu teléfono móvil o a la app Fuel Master). ' +
            'Los sensores AG-BFLS solo admiten UNA conexión Bluetooth activa a la vez.\n\n' +
            '• PASOS PARA RESOLVER:\n' +
            '1. Desactiva el Bluetooth de tu teléfono móvil o cierra por completo la app Fuel Master.\n' +
            '2. Si el sensor aparece en la lista de Bluetooth de Windows, desconéctalo o apaga y enciende el Bluetooth de tu PC.\n' +
            '3. Acerca el sensor y vuelve a pulsar "Buscar Sensor".'
          );
        } else {
          alert('No se pudo conectar/identificar el sensor BLE:\n' + msg);
        }
      }
    }
  }

  async function disconnectBleSensor() {
    if (bleState.pollTimer) clearInterval(bleState.pollTimer);
    bleState.pollTimer = null;
    if (bleState.pendingCommand) {
      clearTimeout(bleState.pendingCommand.timer);
      bleState.pendingCommand.reject(new Error('Conexión BLE cerrada.'));
      bleState.pendingCommand = null;
    }
    const device = bleState.device;
    if (bleState.charNotify) {
      try { bleState.charNotify.removeEventListener('characteristicvaluechanged', handleBleNotification); } catch (_) {}
    }
    bleState.device = null; bleState.server = null; bleState.charWrite = null; bleState.charNotify = null;
    bleState.sensorId = null; bleState.isConnected = false; bleState.isSimulated = false;
    bleState.isAuthenticated = false; bleState.emptyFreq = null; bleState.fullFreq = null; bleState.outputMode = null;
    bleState.battery = null; bleState.temperature = null; bleState.currentFreq = null; bleState.rssi = null;
    updateBleUI();
    if (device?.gatt?.connected) {
      try { device.gatt.disconnect(); } catch (_) {}
    }
  }

  function simulateBleSensor() {
    if (bleState.pollTimer) clearInterval(bleState.pollTimer);
    bleState.device = null; bleState.server = null; bleState.charWrite = null; bleState.charNotify = null;
    bleState.sensorId = [0x0C, 0x52, 0x02]; // SN: 807426
    bleState.isConnected = false; bleState.isSimulated = true; bleState.isAuthenticated = true;
    bleState.battery = 98; bleState.temperature = 22.5; bleState.currentFreq = 546.2;
    bleState.emptyFreq = 100.0; bleState.fullFreq = 5000.0; bleState.outputMode = 2;
    bleState.calibrationTable = Array.from({ length: 100 }, () => ({ volume: 0, level: 0, data: 0 }));
    updateBleUI();
    setText('bleLiveLevel', '340 mm');
    setText('bleLiveVolume', '249.2 L');
    setText('bleLiveFreq', '546.2 Hz');
    setText('bleLiveBatteryTemp', '98% • 22.5°C');
    let angle = 0;
    bleState.pollTimer = setInterval(() => {
      if (!bleState.isSimulated) return;
      angle += 0.08;
      const level = Math.round((state.calcCache.effH || 370) * (0.6 + Math.sin(angle) * 0.15));
      setText('bleLiveLevel', level + ' mm');
      setText('bleLiveVolume', getVolumeAtHeight(level).toFixed(1) + ' L');
      setText('bleLiveFreq', Math.round(15200 - (angle % 6.28) * 760) + ' Hz');
      setText('bleLiveBatteryTemp', '98% • 24.5°C');
    }, 1500);
    showToast('Modo DEMO activo: no hay comunicación con un sensor físico.');
  }

  async function authenticateBleSensor() {
    const input = document.getElementById('bleCredentialInput');
    const bytes = parseBleCredential(input?.value || '');
    if (!bytes) {
      alert('Introduce exactamente 16 caracteres hexadecimales (8 bytes) entregados por el fabricante.');
      return;
    }
    if (bleState.isSimulated) {
      showToast('DEMO: no se autentica ningún sensor físico.');
      return;
    }
    if (!bleState.isConnected) { alert('Conecta el sensor primero.'); return; }
    try {
      const response = await sendBleCommand(0x12, bytes, 6000);
      bleState.isAuthenticated = isSuccessAck(response, 0x12);
      updateBleUI();
      if (!bleState.isAuthenticated) throw new Error('El sensor no confirmó la autenticación.');
      if (input) input.value = '';
      showToast('Autenticación confirmada por el sensor.');
    } catch (error) {
      bleState.isAuthenticated = false; updateBleUI();
      alert('Autenticación no confirmada: ' + error.message);
    }
  }

  async function readBleAdvancedDiagnostics() {
    if (!bleState.isConnected || bleState.isSimulated) {
      alert('Conecta un sensor físico para leer sus datos de diagnóstico.');
      return;
    }
    const readPayload = async (command, timeout = 3500) => {
      try {
        const response = await sendBleCommand(command, [], timeout);
        return response ? response.payload : null;
      } catch (_) { return null; }
    };
    try {
      // El protocolo permite una sola solicitud pendiente: leer en serie, nunca en paralelo.
      const versionPayload = await readPayload(0x26, 2500);
      const addressPayload = await readPayload(0x20);
      const advertisingPayload = await readPayload(0x21);
      const intervalPayload = await readPayload(0x05);
      const powerPayload = await readPayload(0x0b);
      const coordinatePayload = await readPayload(0x1b);
      const details = [];
      if (versionPayload) details.push('FW ' + AoooGProtocol.parseFirmwareVersion(versionPayload));
      if (addressPayload) details.push('BLE ' + AoooGProtocol.parseBleAddress(addressPayload) + ' (no es el SN)');
      if (advertisingPayload) details.push('ADV ' + (AoooGProtocol.parseAdvertisingProtocol(advertisingPayload) === 0 ? 'AOOOG' : 'Universal'));
      if (intervalPayload?.length === 1) details.push('Intervalo ' + intervalPayload[0] + ' s');
      if (powerPayload?.length === 1) details.push('TX ' + (powerPayload[0] > 127 ? powerPayload[0] - 256 : powerPayload[0]) + ' dBm');
      if (coordinatePayload) details.push('Coordenada 1B ' + AoooGProtocol.parseCalibrationCoordinate(coordinatePayload).toFixed(0));
      if (!details.length) throw new Error('El sensor no respondió a los comandos de diagnóstico.');
      const log = document.getElementById('bleStatusLog');
      if (log) log.innerText = details.join(' • ');
      showToast('Diagnóstico BLE leído desde el sensor.');
    } catch (error) {
      alert('No se pudo completar el diagnóstico: ' + error.message);
    }
  }

  async function setBleBroadcastInterval() {
    const input = document.getElementById('bleBroadcastInterval');
    const seconds = Number(input?.value);
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 255) {
      alert('El intervalo debe estar entre 1 y 255 segundos.');
      return;
    }
    try {
      const ack = await sendBleCommand(0x04, [seconds], 6000);
      if (!isSuccessAck(ack, 0x04)) throw new Error('El sensor no confirmó el intervalo.');
      const readback = await sendBleCommand(0x05, [], 6000);
      if (!readback || readback.payload.length !== 1 || readback.payload[0] !== seconds) throw new Error('La lectura 0x05 no coincide con el intervalo solicitado.');
      showToast('Intervalo de publicidad confirmado: ' + seconds + ' s.');
    } catch (error) { alert('No se pudo cambiar el intervalo: ' + error.message); }
  }

  async function setBleTransmitPower() {
    const select = document.getElementById('bleTransmitPower');
    const power = Number(select?.value);
    const allowed = [-40, -20, -16, -12, -8, -4, 0, 3, 4];
    if (!allowed.includes(power)) { alert('Potencia TX no admitida por el protocolo.'); return; }
    try {
      const ack = await sendBleCommand(0x0a, [power & 0xff], 6000);
      if (!isSuccessAck(ack, 0x0a)) throw new Error('El sensor no confirmó la potencia TX.');
      const readback = await sendBleCommand(0x0b, [], 6000);
      const actual = readback?.payload?.length === 1 ? (readback.payload[0] > 127 ? readback.payload[0] - 256 : readback.payload[0]) : null;
      if (actual !== power) throw new Error('La potencia leída de vuelta no coincide.');
      showToast('Potencia TX confirmada: ' + actual + ' dBm.');
    } catch (error) { alert('No se pudo cambiar la potencia: ' + error.message); }
  }

  async function setBleContinueAfterRestart() {
    const select = document.getElementById('bleContinueAfterRestart');
    const enabled = select?.value === '1';
    try {
      const ack = await sendBleCommand(0x0c, [enabled ? 1 : 0], 6000);
      if (!isSuccessAck(ack, 0x0c)) throw new Error('El sensor no confirmó el ajuste.');
      const params = await sendBleCommand(0x0d, [], 6000);
      const parsed = AoooGProtocol.parseParameters(params?.payload);
      if (parsed.continueAfterRestart !== enabled) throw new Error('La lectura 0x0D no coincide con el ajuste solicitado.');
      showToast('Continuar después de reinicio: ' + (enabled ? 'activado' : 'desactivado') + '.');
    } catch (error) { alert('No se pudo cambiar el ajuste: ' + error.message); }
  }

  async function setBleAdvertisingProtocol() {
    const select = document.getElementById('bleAdvertisingProtocol');
    const protocol = Number(select?.value);
    if (![0, 1].includes(protocol)) return;
    if (!confirm('Cambiar el formato de publicidad BLE puede modificar cómo otras aplicaciones detectan el sensor. ¿Continuar?')) return;
    try {
      const ack = await sendBleCommand(0x22, [protocol], 6000);
      if (!isSuccessAck(ack, 0x22)) throw new Error('El sensor no confirmó el formato de publicidad.');
      const readback = await sendBleCommand(0x21, [], 6000);
      if (AoooGProtocol.parseAdvertisingProtocol(readback?.payload) !== protocol) throw new Error('La lectura 0x21 no coincide con el formato solicitado.');
      showToast('Formato de publicidad confirmado. El sensor puede requerir un nuevo escaneo.');
    } catch (error) { alert('No se pudo cambiar el formato de publicidad: ' + error.message); }
  }

  async function readBleSensorParameters() {
    if (bleState.isSimulated) {
      setText('bleFreqEmpty', bleState.emptyFreq.toLocaleString() + ' Hz');
      setText('bleFreqFull', bleState.fullFreq.toLocaleString() + ' Hz');
      setText('bleDeltaFreq', 'Delta: ' + Math.abs(bleState.emptyFreq - bleState.fullFreq).toLocaleString() + ' Hz');
      showToast('DEMO: parámetros simulados, no leídos de un sensor.');
      return;
    }
    try {
      const response = await sendBleCommand(0x0d, [], 6000);
      if (!response || response.payload.length !== 13) throw new Error('Respuesta 0x0D inválida.');
      const params = AoooGProtocol.parseParameters(response.payload);
      const empty = params.emptyFrequency, full = params.fullFrequency;
      bleState.emptyFreq = empty; bleState.fullFreq = full;
      bleState.outputMode = params.outputMode;
      setText('bleFreqEmpty', empty.toLocaleString() + ' Hz');
      setText('bleFreqFull', full.toLocaleString() + ' Hz');
      setText('bleDeltaFreq', 'Delta: ' + Math.abs(empty - full).toLocaleString() + ' Hz');
      const calibrationState = (empty === 0 || full === 0) ? ' • Calibración vacío/lleno pendiente' : '';
      setText('bleStatusLog', '0x0D OK • Modo ' + params.outputMode + ' • Intervalo ' + params.broadcastInterval + ' s • Potencia ' + params.transmitPower + ' dBm' + calibrationState);
      updateBleUI();
      showToast('Parámetros leídos y validados desde el sensor.');
    } catch (error) { alert('No se pudieron leer los parámetros: ' + error.message); }
  }

  function saveBleSensorHeight() {
    const input = document.getElementById('bleSensorHeight');
    const value = Number(input?.value || 0);
    if (!Number.isFinite(value) || value <= 0 || value > 65535) {
      alert('Introduce una altura local válida entre 1 y 65535 mm.'); return;
    }
    state.tank.height = value; state.currentLevelMm = value;
    syncInputsFromState(); updateAllUI();
    const log = document.getElementById('bleStatusLog');
    if (log) log.innerText = '[' + new Date().toLocaleTimeString() + '] Altura aplicada únicamente al modelo local: ' + value + ' mm. No se escribió en el sensor.';
    showToast('Altura aplicada al cálculo local; no se modificó el sensor.');
  }

  function decodeCalibrationBlock(response, startIndex) {
    if (!response || response.payload.length !== 80) throw new Error('Bloque 0x15 inválido en índice ' + startIndex + '.');
    const view = new DataView(response.payload.buffer, response.payload.byteOffset, response.payload.byteLength);
    return Array.from({ length: 10 }, (_, i) => ({
      volume: view.getFloat32(i * 8, true),
      level: view.getUint16(i * 8 + 4, true),
      data: view.getUint16(i * 8 + 6, true)
    }));
  }

  async function readBleCalibrationTable() {
    const progress = document.getElementById('bleProgressContainer');
    const bar = document.getElementById('bleProgressBar');
    const label = document.getElementById('bleProgressLabel');
    const pct = document.getElementById('bleProgressPct');
    const log = document.getElementById('bleStatusLog');
    if (progress) progress.style.display = 'block';
    try {
      const rows = [];
      for (let block = 0; block < 10; block++) {
        const start = block * 10;
        if (label) label.innerText = 'Leyendo bloque ' + (block + 1) + '/10...';
        let decoded;
        if (bleState.isSimulated) {
          await new Promise(resolve => setTimeout(resolve, 80));
          decoded = bleState.calibrationTable.slice(start, start + 10);
        } else {
          const response = await sendBleCommand(0x15, [start], 9000);
          decoded = decodeCalibrationBlock(response, start);
        }
        rows.push(...decoded);
        if (bar) bar.style.width = ((block + 1) * 10) + '%';
        if (pct) pct.innerText = ((block + 1) * 10) + '%';
      }
      if (rows.length !== 100) throw new Error('No se recibieron los 100 registros.');
      bleState.calibrationTable = rows;
      if (label) label.innerText = 'Lectura completa: 100 registros recibidos.';
      if (log) log.innerText = '[' + new Date().toLocaleTimeString() + '] Lectura real completada: 100 slots, 10 bloques recibidos y decodificados.';
      showToast(bleState.isSimulated ? 'DEMO: tabla simulada leída.' : 'Se leyeron los 100 registros del sensor.');
      if (bleState.isSimulated) console.info('Tabla DEMO; no corresponde a memoria física.');
    } catch (error) {
      if (label) label.innerText = 'Lectura incompleta; no se verificó la tabla.';
      if (log) log.innerText = '[' + new Date().toLocaleTimeString() + '] ERROR de lectura: ' + error.message;
      alert('No se pudo leer la tabla completa: ' + error.message);
    }
  }

  function calibrationRowsForUpload() {
    if (!state.isImported || !Array.isArray(state.importedRows)) {
      throw new Error('Para escribir el sensor debes importar una tabla con coordenadas Data reales. La tabla geométrica calculada no sustituye las coordenadas 0x1B medidas.');
    }
    const rows = state.importedRows.map(row => ({
      data: Number(row.data), level: Number(row.level), volume: Number(row.volume)
    }));
    if (rows.length && (rows[0].data !== 0 || rows[0].level !== 0 || rows[0].volume !== 0)) rows.unshift({ data: 0, level: 0, volume: 0 });
    if (rows.length < 2 || rows.length > 100) throw new Error('La tabla debe tener entre 2 y 100 registros.');
    let previous = { data: -1, level: -1, volume: -1 };
    rows.forEach((row, index) => {
      if (!Number.isInteger(row.data) || row.data < 0 || row.data > 5000 ||
          !Number.isInteger(row.level) || row.level < 0 || row.level > 65535 ||
          !Number.isFinite(row.volume) || row.volume < 0) throw new Error('Registro ' + (index + 1) + ' fuera de rango.');
      if (index > 0 && (row.data <= previous.data || row.level <= previous.level || row.volume < previous.volume)) {
        throw new Error('Data y Level deben crecer estrictamente y Volume no puede disminuir (registro ' + (index + 1) + ').');
      }
      previous = row;
    });
    if (rows[0].data !== 0 || rows[0].level !== 0 || rows[0].volume !== 0) throw new Error('Falta el origen 0 / 0 / 0.');
    while (rows.length < 100) rows.push({ data: 0, level: 0, volume: 0 });
    return rows;
  }

  function bytesEqual(a, b) {
    return a.length === b.length && a.every((value, index) => value === b[index]);
  }

  async function readOutputMode() {
    const response = await sendBleCommand(0x1a, [], 6000);
    if (!response || response.payload.length !== 1 || ![0, 1, 2].includes(response.payload[0])) throw new Error('No se pudo leer el modo de salida actual.');
    return response.payload[0];
  }

  async function writeOutputMode(mode) {
    const ack = await sendBleCommand(0x19, [mode], 6000);
    if (!isSuccessAck(ack, 0x19)) throw new Error('El sensor no confirmó el cambio de modo.');
    const actual = await readOutputMode();
    if (actual !== mode) throw new Error('El modo leído (' + actual + ') no coincide con el solicitado (' + mode + ').');
    bleState.outputMode = actual;
    return actual;
  }

  async function restoreCalibration(backup, previousMode) {
    let tableOk = true;
    for (let block = 0; block < 10; block++) {
      const start = block * 10;
      const payload = [start, ...backup[block]];
      const ack = await sendBleCommand(0x16, payload, 10000);
      if (!isSuccessAck(ack, 0x16)) { tableOk = false; break; }
      const check = await sendBleCommand(0x15, [start], 10000);
      if (!check || !bytesEqual(Array.from(check.payload), backup[block])) { tableOk = false; break; }
    }
    let modeOk = false;
    try { modeOk = (await writeOutputMode(previousMode)) === previousMode; } catch (_) {}
    return tableOk && modeOk;
  }

  async function uploadCalibrationTableToBle() {
    const log = document.getElementById('bleStatusLog');
    const label = document.getElementById('bleProgressLabel');
    const progress = document.getElementById('bleProgressContainer');
    const bar = document.getElementById('bleProgressBar');
    const pct = document.getElementById('bleProgressPct');
    try {
      if (bleState.isSimulated) throw new Error('Modo DEMO: no se permite simular una escritura como si fuera una calibración física.');
      if (!bleState.isConnected || !bleState.isAuthenticated) throw new Error('Conecta y autentica el sensor con la credencial oficial antes de escribir.');
      const rows = calibrationRowsForUpload();
      if (progress) progress.style.display = 'block';
      if (label) label.innerText = 'Leyendo modo y respaldando memoria original...';
      const originalMode = await readOutputMode();
      const backup = [];
      for (let block = 0; block < 10; block++) {
        const response = await sendBleCommand(0x15, [block * 10], 10000);
        if (!response || response.payload.length !== 80) throw new Error('No se pudo respaldar el bloque ' + block + '. Escritura cancelada.');
        backup.push(Array.from(response.payload));
      }
      try {
        for (let block = 0; block < 10; block++) {
          const start = block * 10;
          const payload = [start];
          for (let i = start; i < start + 10; i++) payload.push(...AoooGProtocol.rowToBytes(rows[i].volume, rows[i].level, rows[i].data));
          if (label) label.innerText = 'Escribiendo bloque ' + (block + 1) + '/10...';
          const ack = await sendBleCommand(0x16, payload, 10000);
          if (!isSuccessAck(ack, 0x16)) throw new Error('El sensor no confirmó la escritura del bloque ' + block + '.');
          const readBack = await sendBleCommand(0x15, [start], 10000);
          if (!readBack || !bytesEqual(Array.from(readBack.payload), payload.slice(1))) throw new Error('La lectura de retorno no coincide en el bloque ' + block + '.');
          if (bar) bar.style.width = ((block + 1) * 10) + '%';
          if (pct) pct.innerText = ((block + 1) * 10) + '%';
        }
        if (label) label.innerText = 'Verificando modo de salida Litros (0x02)...';
        await writeOutputMode(0x02);
      } catch (writeError) {
        if (label) label.innerText = 'Fallo detectado. Restaurando tabla y modo anteriores...';
        const restored = await restoreCalibration(backup, originalMode);
        throw new Error(writeError.message + (restored ? ' Se restauraron y verificaron tabla y modo anteriores.' : ' ATENCIÓN: no se pudo confirmar la restauración completa; no desconectes el sensor y revisa la memoria.'));
      }
      bleState.calibrationTable = rows.map(row => ({ volume: row.volume, level: row.level, data: row.data }));
      if (label) label.innerText = '100 slots escritos y leídos de retorno; modo litros verificado.';
      if (log) log.innerText = '[' + new Date().toLocaleTimeString() + '] PASS: 10 bloques escritos, 10 lecturas byte a byte y modo 0x02 leído de vuelta.';
      showToast('Calibración transferida y verificada por lectura de retorno.');
    } catch (error) {
      if (log) log.innerText = '[' + new Date().toLocaleTimeString() + '] ERROR: ' + error.message;
      alert('No se completó la calibración: ' + error.message);
    }
  }

  async function setBleEmptyPoint() {
    if (!confirm('¿Estanque vacío y sonda seca? Se fijará el punto vacío en el sensor.')) return;
    try {
      if (bleState.isSimulated) throw new Error('DEMO: no se modifica ningún sensor físico.');
      if (!bleState.isAuthenticated) throw new Error('Autentica el sensor primero.');
      const response = await sendBleCommand(0x10, [], 6000);
      if (!isSuccessAck(response, 0x10)) throw new Error('El sensor no confirmó el punto vacío.');
      await readBleSensorParameters();
      showToast('Punto vacío confirmado por el sensor.');
    } catch (error) { alert('No se fijó el punto vacío: ' + error.message); }
  }

  async function setBleFullPoint() {
    if (!confirm('¿La sonda está completamente sumergida? Se fijará el punto lleno en el sensor.')) return;
    try {
      if (bleState.isSimulated) throw new Error('DEMO: no se modifica ningún sensor físico.');
      if (!bleState.isAuthenticated) throw new Error('Autentica el sensor primero.');
      const response = await sendBleCommand(0x11, [], 6000);
      if (!isSuccessAck(response, 0x11)) throw new Error('El sensor no confirmó el punto lleno.');
      await readBleSensorParameters();
      showToast('Punto lleno confirmado por el sensor.');
    } catch (error) { alert('No se fijó el punto lleno: ' + error.message); }
  }

  function isValidSensorCalibrationTable(rows) {
    if (!Array.isArray(rows) || rows.length !== 100) return false;
    if (rows[0].volume !== 0 || rows[0].level !== 0 || rows[0].data !== 0) return false;
    let ended = false, active = 0;
    let previous = { volume: -1, level: -1, data: -1 };
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const terminator = row.volume === 0 && row.level === 0 && row.data === 0;
      if (i > 0 && terminator) { ended = true; continue; }
      if (ended || !Number.isFinite(row.volume) || row.volume < 0 ||
          !Number.isInteger(row.level) || row.level < 0 ||
          !Number.isInteger(row.data) || row.data < 0 || row.data > 5000 ||
          row.volume < previous.volume || row.level <= previous.level || row.data <= previous.data) return false;
      previous = row;
      active++;
    }
    return active >= 2;
  }

  async function setBleOutputModeFromSelect() {
    const select = document.getElementById('selBleOutputMode');
    const mode = Number.parseInt(select?.value || '2', 10);
    if (![0, 1, 2].includes(mode)) { alert('Modo de salida inválido.'); return; }
    try {
      if (bleState.isSimulated) throw new Error('DEMO: no se modifica ningún sensor físico.');
      if ((mode === 1 || mode === 2) && !isValidSensorCalibrationTable(bleState.calibrationTable)) {
        throw new Error('Los modos mm/L requieren una tabla de calibración válida. Lee la tabla del sensor o transfiere una tabla y verifica los 100 slots antes de cambiar el modo.');
      }
      await writeOutputMode(mode);
      showToast('Modo de salida confirmado: ' + ({ 0: 'Porcentaje', 1: 'Milímetros', 2: 'Litros' })[mode] + '.');
    } catch (error) { alert('No se pudo aplicar el modo: ' + error.message); }
  }

  async function rebootBleSensor() {
    if (!confirm('¿Reiniciar el sensor?')) return;
    try {
      if (bleState.isSimulated) throw new Error('DEMO: no se reinicia ningún sensor físico.');
      if (!bleState.isAuthenticated) throw new Error('Autentica el sensor primero.');
      const response = await sendBleCommand(0x01, [], 6000);
      if (!isSuccessAck(response, 0x01)) throw new Error('El sensor no confirmó el reinicio.');
      showToast('Reinicio confirmado; el sensor puede desconectarse momentáneamente.');
    } catch (error) { alert('No se pudo confirmar el reinicio: ' + error.message); }
  }

  async function sleepBleSensor() {
    if (!confirm('¿Poner el sensor en hibernación? Se perderá la conexión BLE.')) return;
    try {
      if (bleState.isSimulated) throw new Error('DEMO: no se hiberna ningún sensor físico.');
      if (!bleState.isAuthenticated) throw new Error('Autentica el sensor primero.');
      const response = await sendBleCommand(0x02, [], 6000);
      if (!isSuccessAck(response, 0x02)) throw new Error('El sensor no confirmó la hibernación.');
      showToast('Hibernación confirmada por el sensor.');
      await disconnectBleSensor();
    } catch (error) { alert('No se pudo confirmar la hibernación: ' + error.message); }
  }

  async function importCalibrationFile(file) {
    if (!file) return;
    try {
      const name = file.name.toLowerCase();
      let importedRows;
      if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
        if (!window.ExcelJS) throw new Error('ExcelJS no está disponible.');
        const workbook = new window.ExcelJS.Workbook();
        await workbook.xlsx.load(await file.arrayBuffer());
        let lastError = null;
        importedRows = null;
        for (const worksheet of workbook.worksheets) {
          const matrix = [];
          worksheet.eachRow({ includeEmpty: false }, row => {
            matrix[row.number - 1] = Array.from({ length: row.cellCount }, (_, index) => row.getCell(index + 1).value);
          });
          try { importedRows = parseCalibrationMatrix(matrix); break; }
          catch (error) { lastError = error; }
        }
        if (!importedRows) throw new Error('No se encontró una hoja con columnas Data, Level y Volume. ' + (lastError?.message || ''));
      } else if (name.endsWith('.csv') || name.endsWith('.txt')) {
        importedRows = parseCalibrationDelimitedText(await file.text());
      } else {
        throw new Error('Formato no admitido. Selecciona XLSX, CSV o TXT.');
      }
      state.isImported = true;
      state.importedRows = importedRows;
      state.tank.height = importedRows[importedRows.length - 1].level;
      state.currentLevelMm = state.tank.height;
      syncInputsFromState();
      state.importedTankSignature = JSON.stringify(state.tank);
      updateAllUI();
      showToast('Tabla importada y validada: ' + importedRows.length + ' registros. Se preservaron Data, Level y Volume.');
    } catch (error) {
      alert('No se importó la calibración: ' + error.message);
    }
  }

  function bindEvents() {
    const typeSelect = document.getElementById('tankTypeSelect');
    if (typeSelect) {
      typeSelect.addEventListener('change', (e) => {
        state.tank.type = e.target.value;
        toggleGeometrySubsections();
        updateAllUI();
      });
    }

    const presetSelect = document.getElementById('presetSelect');
    if (presetSelect) {
      presetSelect.addEventListener('change', (e) => loadPreset(e.target.value));
    }

    const btnTransverse = document.getElementById('btnPlaneTransverse');
    const btnLongitudinal = document.getElementById('btnPlaneLongitudinal');
    const btn3D = document.getElementById('btnView3D');
    const cadCanvasEl = document.getElementById('cadCanvas');
    const hintEl = document.getElementById('viewportHint');

    function setActiveView(mode) {
      state.viewMode = mode;
      [btnTransverse, btnLongitudinal, btn3D].forEach(b => b && b.classList.remove('active'));

      const threeCont = document.getElementById('threeContainerWrapper') || document.getElementById('threeContainer');

      if (mode === 'plane-transverse') {
        if (btnTransverse) btnTransverse.classList.add('active');
        if (hintEl) hintEl.innerText = 'Arrastra el nivel para aforar • Arrastra las esquinas para ajustar radios';
        if (cadCanvasEl) cadCanvasEl.style.display = 'block';
        if (threeCont) threeCont.style.display = 'none';
        resizeCadCanvas();
        renderCad();
      } else if (mode === 'plane-longitudinal') {
        if (btnLongitudinal) btnLongitudinal.classList.add('active');
        if (hintEl) hintEl.innerText = 'Arrastra el nivel para aforar • Arrastra las esquinas para ajustar radios';
        if (cadCanvasEl) cadCanvasEl.style.display = 'block';
        if (threeCont) threeCont.style.display = 'none';
        resizeCadCanvas();
        renderCad();
      } else if (mode === 'view-3d') {
        if (btn3D) btn3D.classList.add('active');
        if (hintEl) hintEl.innerText = 'Vista 3D Interactiva • Clic izquierdo: orbitar • Rueda: zoom • Clic derecho: mover';
        if (cadCanvasEl) cadCanvasEl.style.display = 'none';
        if (threeCont) threeCont.style.display = 'block';
        initThreeViewer();
        onThreeResize();
        sync3DToolbarUI();
        updateThreeTank();
      }
    }

    const btnSolid = document.getElementById('btn3DModeSolid');
    const btnXRay = document.getElementById('btn3DModeXRay');
    const btnWire = document.getElementById('btn3DModeWire');

    function sync3DToolbarUI() {
      if (!btnSolid || !btnXRay) return;
      if (state.view3DShading === 'xray') {
        btnSolid.style.background = 'transparent';
        btnSolid.style.color = '#94a3b8';
        btnSolid.style.border = '1px solid #475569';
        btnXRay.style.background = '#0284c7';
        btnXRay.style.color = '#ffffff';
        btnXRay.style.border = 'none';
      } else {
        btnSolid.style.background = '#0284c7';
        btnSolid.style.color = '#ffffff';
        btnSolid.style.border = 'none';
        btnXRay.style.background = 'transparent';
        btnXRay.style.color = '#94a3b8';
        btnXRay.style.border = '1px solid #475569';
      }
      if (btnWire) {
        if (state.show3DWireframe) {
          btnWire.style.background = '#334155';
          btnWire.style.color = '#38bdf8';
          btnWire.style.borderColor = '#0284c7';
        } else {
          btnWire.style.background = 'transparent';
          btnWire.style.color = '#64748b';
          btnWire.style.borderColor = '#334155';
        }
      }
    }

    if (btnSolid) {
      btnSolid.addEventListener('click', () => {
        state.view3DShading = 'solid';
        sync3DToolbarUI();
        updateThreeTank();
      });
    }
    if (btnXRay) {
      btnXRay.addEventListener('click', () => {
        state.view3DShading = 'xray';
        sync3DToolbarUI();
        updateThreeTank();
      });
    }
    if (btnWire) {
      btnWire.addEventListener('click', () => {
        state.show3DWireframe = !state.show3DWireframe;
        sync3DToolbarUI();
        updateThreeTank();
      });
    }

    if (btnTransverse) btnTransverse.addEventListener('click', () => setActiveView('plane-transverse'));
    if (btnLongitudinal) btnLongitudinal.addEventListener('click', () => setActiveView('plane-longitudinal'));
    if (btn3D) btn3D.addEventListener('click', () => setActiveView('view-3d'));

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const content = document.getElementById(btn.dataset.tab);
        if (content) content.classList.add('active');
      });
    });

    bindInput('tankLength', (v) => { getActiveTank().length = v; });
    bindInput('tankWidth', (v) => {
      const active = getActiveTank();
      active.width = v;
      if (active.type === 'cylinder_horizontal') {
        active.height = v;
        const hInput = document.getElementById('tankHeight');
        if (hInput) hInput.value = v;
      }
    });
    bindInput('tankHeight', (v) => {
      const active = getActiveTank();
      active.height = v;
      if (active.type === 'cylinder_horizontal') {
        active.width = v;
        const wInput = document.getElementById('tankWidth');
        if (wInput) wInput.value = v;
      }
    });
    bindInput('tankThickness', (v) => { getActiveTank().thickness = v; });

    const dimTypeSelect = document.getElementById('tankDimType');
    if (dimTypeSelect) {
      dimTypeSelect.addEventListener('change', (e) => {
        getActiveTank().dimType = e.target.value;
        updateAllUI();
      });
    }

    bindInput('stepWidth', (v) => { getActiveTank().stepWidth = v; });
    bindInput('stepHeight', (v) => { getActiveTank().stepHeight = v; });
    const stepSideSelect = document.getElementById('stepSide');
    if (stepSideSelect) {
      stepSideSelect.addEventListener('change', (e) => {
        getActiveTank().stepSide = e.target.value;
        updateAllUI();
      });
    }

    bindInput('tank2Length', (v) => { getActiveTank().tank2Length = v; });
    bindInput('tank2Width', (v) => { getActiveTank().tank2Width = v; });
    bindInput('tank2Height', (v) => { getActiveTank().tank2Height = v; });

    bindInput('d_r_bottom_front', (v) => { getActiveTank().d_r_bottom_front = v; });
    bindInput('d_r_top_front', (v) => { getActiveTank().d_r_top_front = v; });
    bindInput('d_r_back_corners', (v) => { getActiveTank().d_r_back_corners = v; });

    bindInput('r_inf_li', (v) => { getActiveTank().r_inf_li = v; });
    bindInput('r_inf_ld', (v) => { getActiveTank().r_inf_ld = v; });
    bindInput('r_sup_li', (v) => { getActiveTank().r_sup_li = v; });
    bindInput('r_sup_ld', (v) => { getActiveTank().r_sup_ld = v; });

    bindInput('r_inf_af', (v) => { getActiveTank().r_inf_af = v; });
    bindInput('r_inf_ap', (v) => { getActiveTank().r_inf_ap = v; });
    bindInput('r_sup_af', (v) => { getActiveTank().r_sup_af = v; });
    bindInput('r_sup_ap', (v) => { getActiveTank().r_sup_ap = v; });
    bindInput('r_vert', (v) => { getActiveTank().r_vert = v; });
    bindInput('r_vert_fi', (v) => { getActiveTank().r_vert_fi = v; });
    bindInput('r_vert_fd', (v) => { getActiveTank().r_vert_fd = v; });
    bindInput('r_vert_pi', (v) => { getActiveTank().r_vert_pi = v; });
    bindInput('r_vert_pd', (v) => { getActiveTank().r_vert_pd = v; });

    // Botón Toggle y Controles Simplificados de Estanque Plástico
    const btnToggleRecovecos = document.getElementById('btnToggleRecovecos');
    if (btnToggleRecovecos) {
      btnToggleRecovecos.addEventListener('click', () => {
        state.tank.hasRecovecos = !state.tank.hasRecovecos;
        syncRecovecosUI();
        updateAllUI();
      });
    }

    const sliderTextura = document.getElementById('sliderTexturaRecoveco');
    if (sliderTextura) {
      sliderTextura.addEventListener('input', (e) => {
        state.tank.texturaLevel = Number(e.target.value) || 50;
        applyTextura();
        updateAllUI();
      });
    }

    const btnMenos = document.getElementById('btnTexturaMenos');
    if (btnMenos) {
      btnMenos.addEventListener('click', () => {
        state.tank.texturaLevel = Math.max(10, (state.tank.texturaLevel || 50) - 15);
        if (sliderTextura) sliderTextura.value = state.tank.texturaLevel;
        applyTextura();
        updateAllUI();
      });
    }

    const btnNormal = document.getElementById('btnTexturaNormal');
    if (btnNormal) {
      btnNormal.addEventListener('click', () => {
        state.tank.texturaLevel = 50;
        if (sliderTextura) sliderTextura.value = 50;
        applyTextura();
        updateAllUI();
      });
    }

    const btnMas = document.getElementById('btnTexturaMas');
    if (btnMas) {
      btnMas.addEventListener('click', () => {
        state.tank.texturaLevel = Math.min(90, (state.tank.texturaLevel || 50) + 15);
        if (sliderTextura) sliderTextura.value = state.tank.texturaLevel;
        applyTextura();
        updateAllUI();
      });
    }

    // Controles de Chaflán de Chasis y Presets de Estanques Plásticos
    const chkRecChasis = document.getElementById('chkRecovecoChasis');
    if (chkRecChasis) {
      chkRecChasis.addEventListener('change', (e) => {
        state.tank.recovecoEnabled = e.target.checked;
        updateAllUI();
      });
    }

    const selRecSide = document.getElementById('recovecoSide');
    if (selRecSide) {
      selRecSide.addEventListener('change', (e) => {
        state.tank.recovecoSide = e.target.value;
        updateAllUI();
      });
    }

    bindInput('recovecoWidth', (v) => { state.tank.recovecoWidth = v; });
    bindInput('recovecoHeight', (v) => { state.tank.recovecoHeight = v; });

    // Plantillas Rápidas con Medidas y Chaflán Físico Real
    const btnPresetVW150 = document.getElementById('btnPresetVW150');
    if (btnPresetVW150) {
      btnPresetVW150.addEventListener('click', () => {
        state.tank.type = 'rectangular';
        state.tank.length = 1200;
        state.tank.width = 520;
        state.tank.height = 370;
        state.tank.thickness = 8.0;
        state.tank.dimType = 'external';
        state.tank.hasRecovecos = true;
        state.tank.recovecoEnabled = true;
        state.tank.recovecoSide = 'bottom_left';
        state.tank.recovecoWidth = 190;
        state.tank.recovecoHeight = 175;
        state.tank.texturaLevel = 50;
        state.tank.r_inf_li = 90; state.tank.r_inf_ld = 90; state.tank.r_inf_af = 90; state.tank.r_inf_ap = 90;
        state.tank.r_sup_li = 60; state.tank.r_sup_ld = 60; state.tank.r_sup_af = 60; state.tank.r_sup_ap = 60;
        state.tank.r_vert = 80; state.tank.r_vert_fi = 80; state.tank.r_vert_fd = 80; state.tank.r_vert_pi = 80; state.tank.r_vert_pd = 80;
        state.currentLevelMm = 370;
        syncInputsFromState();
        updateAllUI();
        showToast('Preset VW 150L (Bepô) cargado: Capacidad neta ~150 Litros con chaflán de chasis.');
      });
    }

    const btnPresetCaren300 = document.getElementById('btnPresetCaren300');
    if (btnPresetCaren300) {
      btnPresetCaren300.addEventListener('click', () => {
        state.tank.type = 'rectangular';
        state.tank.length = 1050;
        state.tank.width = 670;
        state.tank.height = 530;
        state.tank.thickness = 8.0;
        state.tank.dimType = 'external';
        state.tank.hasRecovecos = true;
        state.tank.recovecoEnabled = true;
        state.tank.recovecoSide = 'bottom_left';
        state.tank.recovecoWidth = 220;
        state.tank.recovecoHeight = 210;
        state.tank.texturaLevel = 50;
        state.tank.r_inf_li = 100; state.tank.r_inf_ld = 100; state.tank.r_inf_af = 100; state.tank.r_inf_ap = 100;
        state.tank.r_sup_li = 80; state.tank.r_sup_ld = 80; state.tank.r_sup_af = 80; state.tank.r_sup_ap = 80;
        state.tank.r_vert = 100; state.tank.r_vert_fi = 100; state.tank.r_vert_fd = 100; state.tank.r_vert_pi = 100; state.tank.r_vert_pd = 100;
        state.currentLevelMm = 530;
        syncInputsFromState();
        updateAllUI();
        showToast('Preset Caren 300L cargado: Capacidad neta ~300 Litros con chaflán de chasis.');
      });
    }

    const btnPresetBepo300 = document.getElementById('btnPresetBepo300');
    if (btnPresetBepo300) {
      btnPresetBepo300.addEventListener('click', () => {
        state.tank.type = 'rectangular';
        state.tank.length = 1150;
        state.tank.width = 650;
        state.tank.height = 490;
        state.tank.thickness = 8.0;
        state.tank.dimType = 'external';
        state.tank.hasRecovecos = true;
        state.tank.recovecoEnabled = true;
        state.tank.recovecoSide = 'bottom_left';
        state.tank.recovecoWidth = 210;
        state.tank.recovecoHeight = 195;
        state.tank.texturaLevel = 50;
        state.tank.r_inf_li = 100; state.tank.r_inf_ld = 100; state.tank.r_inf_af = 100; state.tank.r_inf_ap = 100;
        state.tank.r_sup_li = 70; state.tank.r_sup_ld = 70; state.tank.r_sup_af = 70; state.tank.r_sup_ap = 70;
        state.tank.r_vert = 100; state.tank.r_vert_fi = 100; state.tank.r_vert_fd = 100; state.tank.r_vert_pi = 100; state.tank.r_vert_pd = 100;
        state.currentLevelMm = 490;
        syncInputsFromState();
        updateAllUI();
        showToast('Preset Bepô 300L cargado: Capacidad neta ~300 Litros con chaflán de chasis.');
      });
    }

    // Botones de Conexión BLE y Transferencia
    const btnBleConnect = document.getElementById('btnBleConnect');
    if (btnBleConnect) {
      btnBleConnect.addEventListener('click', () => {
        bleState.panelOpen = true;
        const panel = document.getElementById('panelBleSensor');
        if (panel) {
          panel.style.display = 'block';
          panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        const notice = document.getElementById('bleMobileNotice');
        if (notice) {
          const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 768;
          notice.style.display = isMobile ? 'block' : 'none';
        }
        if (!bleState.isConnected && !bleState.isSimulated) {
          connectBleSensorTargeted();
        }
      });
    }

    const btnBleScan = document.getElementById('btnBleScan');
    if (btnBleScan) btnBleScan.addEventListener('click', () => connectBleSensorTargeted());

    const btnBleScanAll = document.getElementById('btnBleScanAll');
    if (btnBleScanAll) btnBleScanAll.addEventListener('click', () => connectBleSensor());

    const btnBleEditId = document.getElementById('btnBleEditId');
    if (btnBleEditId) btnBleEditId.addEventListener('click', editBleSensorId);

    const btnBleClose = document.getElementById('btnBleClosePanel');
    if (btnBleClose) {
      btnBleClose.addEventListener('click', () => {
        bleState.panelOpen = false;
        const panel = document.getElementById('panelBleSensor');
        if (panel) panel.style.display = 'none';
      });
    }

    const btnBleDisconnect = document.getElementById('btnBleDisconnect');
    if (btnBleDisconnect) btnBleDisconnect.addEventListener('click', disconnectBleSensor);

    const btnBleSimulate = document.getElementById('btnBleSimulate');
    if (btnBleSimulate) btnBleSimulate.addEventListener('click', simulateBleSensor);

    const btnBleAuth = document.getElementById('btnBleAuth');
    if (btnBleAuth) btnBleAuth.addEventListener('click', authenticateBleSensor);

    const btnBleUpload = document.getElementById('btnBleUploadTable');
    if (btnBleUpload) btnBleUpload.addEventListener('click', uploadCalibrationTableToBle);

    const btnTableUpload = document.getElementById('btnTableUploadBle');
    if (btnTableUpload) btnTableUpload.addEventListener('click', uploadCalibrationTableToBle);

    const btnBleSetEmpty = document.getElementById('btnBleSetEmpty');
    if (btnBleSetEmpty) btnBleSetEmpty.addEventListener('click', setBleEmptyPoint);

    const btnBleSetFull = document.getElementById('btnBleSetFull');
    if (btnBleSetFull) btnBleSetFull.addEventListener('click', setBleFullPoint);

    const btnBleReadParams = document.getElementById('btnBleReadParams');
    if (btnBleReadParams) btnBleReadParams.addEventListener('click', readBleSensorParameters);

    const btnBleSaveHeight = document.getElementById('btnBleSaveHeight');
    if (btnBleSaveHeight) btnBleSaveHeight.addEventListener('click', saveBleSensorHeight);

    const btnBleReadTable = document.getElementById('btnBleReadTable');
    if (btnBleReadTable) btnBleReadTable.addEventListener('click', readBleCalibrationTable);

    const btnBleSetOutputMode = document.getElementById('btnBleSetOutputMode');
    if (btnBleSetOutputMode) btnBleSetOutputMode.addEventListener('click', setBleOutputModeFromSelect);

    const btnBleReboot = document.getElementById('btnBleReboot');
    if (btnBleReboot) btnBleReboot.addEventListener('click', rebootBleSensor);

    const btnBleSleep = document.getElementById('btnBleSleep');
    if (btnBleSleep) btnBleSleep.addEventListener('click', sleepBleSensor);

    const btnBleDiagnostics = document.getElementById('btnBleDiagnostics');
    if (btnBleDiagnostics) btnBleDiagnostics.addEventListener('click', readBleAdvancedDiagnostics);

    const btnBleSetInterval = document.getElementById('btnBleSetInterval');
    if (btnBleSetInterval) btnBleSetInterval.addEventListener('click', setBleBroadcastInterval);

    const btnBleSetPower = document.getElementById('btnBleSetPower');
    if (btnBleSetPower) btnBleSetPower.addEventListener('click', setBleTransmitPower);

    const btnBleSetContinue = document.getElementById('btnBleSetContinue');
    if (btnBleSetContinue) btnBleSetContinue.addEventListener('click', setBleContinueAfterRestart);

    const btnBleSetAdvertising = document.getElementById('btnBleSetAdvertising');
    if (btnBleSetAdvertising) btnBleSetAdvertising.addEventListener('click', setBleAdvertisingProtocol);

    const btnToggle100 = document.getElementById('btnToggleTable100');
    if (btnToggle100) {
      btnToggle100.addEventListener('click', () => {
        state.tableMode = (state.tableMode === 100) ? 30 : 100;
        updateAllUI();
      });
    }

    // Importación Excel / CSV Oficial
    const btnImportExcel = document.getElementById('btnImportExcel');
    const fileImport = document.getElementById('fileImportExcel');
    if (btnImportExcel && fileImport) {
      btnImportExcel.addEventListener('click', () => fileImport.click());
      fileImport.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          importCalibrationFile(e.target.files[0]);
          e.target.value = '';
        }
      });
    }

    bindInput('sensorDataMin', (v) => {
      state.sensor.dataMin = Number(v) || 0;
      updateDeltaFreq();
    });
    bindInput('sensorDataMax', (v) => {
      state.sensor.dataMax = Number(v) || 5000;
      updateDeltaFreq();
    });
    bindInput('sensorFreqEmpty', (v) => {
      const val = Number(v) || 15000;
      getActiveTank().freqEmpty = val;
      state.sensor.freqEmpty = val;
      updateDeltaFreq();
    });
    bindInput('sensorFreqFull', (v) => {
      const val = Number(v) || 10000;
      getActiveTank().freqFull = val;
      state.sensor.freqFull = val;
      updateDeltaFreq();
    });
    bindInput('sensorBottomDead', (v) => { state.sensor.bottomDeadZone = v; });

    const slider = document.getElementById('levelSlider');
    const numInput = document.getElementById('levelNumberInput');

    if (slider) {
      slider.addEventListener('input', (e) => {
        const val = Number(e.target.value) || 0;
        state.currentLevelMm = val;
        if (state.isDualTank) {
          if (state.activeTank === 1) state.currentLevelMm1 = val;
          else state.currentLevelMm2 = val;
        }
        if (numInput) numInput.value = state.currentLevelMm;
        updateAllUI();
      });
    }

    if (numInput) {
      numInput.addEventListener('input', (e) => {
        let val = Number(e.target.value) || 0;
        val = Math.max(0, Math.min(state.calcCache.effH, val));
        state.currentLevelMm = val;
        if (state.isDualTank) {
          if (state.activeTank === 1) state.currentLevelMm1 = val;
          else state.currentLevelMm2 = val;
        }
        if (slider) slider.value = val;
        updateAllUI();
      });
    }

    document.querySelectorAll('.btn-mini').forEach(btn => {
      btn.addEventListener('click', () => {
        const step = Number(btn.dataset.step) || 0;
        let next = state.currentLevelMm + step;
        next = Math.max(0, Math.min(state.calcCache.effH, next));
        state.currentLevelMm = next;
        if (state.isDualTank) {
          if (state.activeTank === 1) state.currentLevelMm1 = next;
          else state.currentLevelMm2 = next;
        }
        updateAllUI();
      });
    });

    const btnExportExcel = document.getElementById('btnExportExcel');
    if (btnExportExcel) btnExportExcel.addEventListener('click', exportAoooGExcel);

    const btnTableExportExcel = document.getElementById('btnTableExportExcel');
    if (btnTableExportExcel) btnTableExportExcel.addEventListener('click', exportAoooGExcel);

    const btnExportCSV = document.getElementById('btnExportCSV');
    if (btnExportCSV) btnExportCSV.addEventListener('click', exportCSV);

    const btnCopyTable = document.getElementById('btnCopyTable');
    if (btnCopyTable) btnCopyTable.addEventListener('click', copyTableToClipboard);

    const btnPrint = document.getElementById('btnPrintCertificate');
    if (btnPrint) btnPrint.addEventListener('click', () => window.print());

    initDualTankControls();
    initFieldCorrectionControls();
    initWizardControls();
  }

  function bindInput(id, callback) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', (e) => {
      callback(Number(e.target.value) || 0);
      updateAllUI();
    });
  }

  function loadPreset(key) {
    const p = PRESETS[key];
    if (!p) return;

    state.tank.type = p.type;
    state.tank.length = p.length || state.tank.length;
    state.tank.width = p.width || state.tank.width;
    state.tank.height = p.height || state.tank.height;
    state.tank.thickness = p.thickness ?? state.tank.thickness;
    state.tank.dimType = p.dimType || 'external';

    if (p.r_inf_li !== undefined) state.tank.r_inf_li = p.r_inf_li;
    if (p.r_inf_ld !== undefined) state.tank.r_inf_ld = p.r_inf_ld;
    if (p.r_sup_li !== undefined) state.tank.r_sup_li = p.r_sup_li;
    if (p.r_sup_ld !== undefined) state.tank.r_sup_ld = p.r_sup_ld;

    if (p.r_inf_af !== undefined) state.tank.r_inf_af = p.r_inf_af;
    if (p.r_inf_ap !== undefined) state.tank.r_inf_ap = p.r_inf_ap;
    if (p.r_sup_af !== undefined) state.tank.r_sup_af = p.r_sup_af;
    if (p.r_sup_ap !== undefined) state.tank.r_sup_ap = p.r_sup_ap;

    if (p.stepWidth !== undefined) state.tank.stepWidth = p.stepWidth;
    if (p.stepHeight !== undefined) state.tank.stepHeight = p.stepHeight;
    if (p.stepSide !== undefined) state.tank.stepSide = p.stepSide;

    if (p.tank2Length !== undefined) state.tank.tank2Length = p.tank2Length;
    if (p.tank2Width !== undefined) state.tank.tank2Width = p.tank2Width;
    if (p.tank2Height !== undefined) state.tank.tank2Height = p.tank2Height;

    if (p.d_r_bottom_front !== undefined) state.tank.d_r_bottom_front = p.d_r_bottom_front;
    if (p.d_r_top_front !== undefined) state.tank.d_r_top_front = p.d_r_top_front;
    if (p.d_r_back_corners !== undefined) state.tank.d_r_back_corners = p.d_r_back_corners;

    if (p.sensor) {
      state.sensor.dataMin = p.sensor.dataMin ?? state.sensor.dataMin;
      state.sensor.dataMax = p.sensor.dataMax ?? state.sensor.dataMax;
      state.sensor.freqEmpty = p.sensor.freqEmpty ?? p.sensor.dataMin ?? state.sensor.freqEmpty;
      state.sensor.freqFull = p.sensor.freqFull ?? p.sensor.dataMax ?? state.sensor.freqFull;
    }

    syncInputsFromState();
    toggleGeometrySubsections();
    updateAllUI();
    showToast(`Plantilla cargada: ${p.name}`);
  }

  function syncInputsFromState() {
    const t = getActiveTank();
    setVal('tankTypeSelect', t.type);
    setVal('tankLength', t.length);
    setVal('tankWidth', t.width);
    setVal('tankHeight', t.height);
    setVal('tankThickness', t.thickness);
    setVal('tankDimType', t.dimType || 'internal');

    setVal('stepWidth', t.stepWidth);
    setVal('stepHeight', t.stepHeight);
    setVal('stepSide', t.stepSide);

    setVal('tank2Length', t.tank2Length);
    setVal('tank2Width', t.tank2Width);
    setVal('tank2Height', t.tank2Height);

    setVal('d_r_bottom_front', t.d_r_bottom_front);
    setVal('d_r_top_front', t.d_r_top_front);
    setVal('d_r_back_corners', t.d_r_back_corners);

    setVal('r_inf_li', t.r_inf_li);
    setVal('r_inf_ld', t.r_inf_ld);
    setVal('r_sup_li', t.r_sup_li);
    setVal('r_sup_ld', t.r_sup_ld);

    setVal('r_inf_af', t.r_inf_af);
    setVal('r_inf_ap', t.r_inf_ap);
    setVal('r_sup_af', t.r_sup_af);
    setVal('r_sup_ap', t.r_sup_ap);
    setVal('r_vert', t.r_vert || 0);
    setVal('r_vert_fi', t.r_vert_fi || 0);
    setVal('r_vert_fd', t.r_vert_fd || 0);
    setVal('r_vert_pi', t.r_vert_pi || 0);
    setVal('r_vert_pd', t.r_vert_pd || 0);

    setVal('vehPlate', state.vehicle.plate || '');
    setVal('sensorSn1', state.tank.sensorSn || '');
    setVal('sensorSn2', state.tank2.sensorSn || '');

    setVal('sensorDataMin', state.sensor.dataMin != null ? state.sensor.dataMin : 0);
    setVal('sensorDataMax', state.sensor.dataMax != null ? state.sensor.dataMax : 5000);
    setVal('sensorFreqEmpty', t.freqEmpty != null ? t.freqEmpty : (state.sensor.freqEmpty || 15000));
    setVal('sensorFreqFull', t.freqFull != null ? t.freqFull : (state.sensor.freqFull || 10000));
    setVal('sensorCutHeightMm', t.cutHeightMm ? t.cutHeightMm : '');
    setVal('sensorBottomDead', state.sensor.bottomDeadZone || 0);
    updateDeltaFreq();

    const tri = t.triangulation || {};
    setVal('triPreDrainHeightMm', tri.preDrainHeightMm != null ? tri.preDrainHeightMm : '');
    setVal('triDrainedLiters', tri.drainedLiters != null ? tri.drainedLiters : '');

    setVal('recovecoWidth', t.recovecoWidth || 190);
    setVal('recovecoHeight', t.recovecoHeight || 175);
    const selSide = document.getElementById('recovecoSide');
    if (selSide) selSide.value = t.recovecoSide || 'bottom_left';
    const chkRec = document.getElementById('chkRecovecoChasis');
    if (chkRec) chkRec.checked = t.recovecoEnabled !== false;

    syncRecovecosUI();
    updateShapeButtonsUI();
  }

  function updateShapeButtonsUI() {
    const activeCfg = getActiveTank();
    const isCyl = activeCfg.type === 'cylinder_horizontal';

    const btnRect = document.getElementById('btnShapeRect');
    const btnCyl = document.getElementById('btnShapeCyl');
    const secRadii = document.getElementById('secRadiiContainer');
    const wrapWidth = document.getElementById('wrapTankWidth');
    const lblHeight = document.getElementById('lblTankHeight');

    if (btnRect && btnCyl) {
      if (isCyl) {
        btnCyl.style.border = '2px solid #0284c7';
        btnCyl.style.background = '#f0f9ff';
        btnCyl.style.color = '#0369a1';
        btnRect.style.border = '1px solid #cbd5e1';
        btnRect.style.background = '#ffffff';
        btnRect.style.color = '#64748b';
      } else {
        btnRect.style.border = '2px solid #0284c7';
        btnRect.style.background = '#f0f9ff';
        btnRect.style.color = '#0369a1';
        btnCyl.style.border = '1px solid #cbd5e1';
        btnCyl.style.background = '#ffffff';
        btnCyl.style.color = '#64748b';
      }
    }

    if (secRadii) secRadii.style.display = isCyl ? 'none' : 'block';
    if (wrapWidth) wrapWidth.style.display = isCyl ? 'none' : 'block';
    if (lblHeight) lblHeight.innerText = isCyl ? 'Diámetro (mm)' : 'Alto (mm)';
  }

  function initDualTankControls() {
    const btnModeSingle = document.getElementById('btnModeSingle');
    const btnModeDual = document.getElementById('btnModeDual');
    const wrapSelector = document.getElementById('dualTankSelectorWrap');
    const tabTank1 = document.getElementById('tabTank1');
    const tabTank2 = document.getElementById('tabTank2');
    const btnCopy = document.getElementById('btnCopyTank1To2');
    const btnShapeRect = document.getElementById('btnShapeRect');
    const btnShapeCyl = document.getElementById('btnShapeCyl');
    const btnBothExcel = document.getElementById('btnExportBothExcel');

    function syncModeButtons() {
      if (!btnModeSingle || !btnModeDual) return;
      if (state.isDualTank) {
        btnModeDual.style.border = '2px solid #0284c7';
        btnModeDual.style.background = '#f0f9ff';
        btnModeDual.style.color = '#0369a1';
        btnModeSingle.style.border = '1.5px solid transparent';
        btnModeSingle.style.background = 'transparent';
        btnModeSingle.style.color = '#64748b';
        if (wrapSelector) wrapSelector.style.display = 'block';
      } else {
        btnModeSingle.style.border = '2px solid #0284c7';
        btnModeSingle.style.background = '#f0f9ff';
        btnModeSingle.style.color = '#0369a1';
        btnModeDual.style.border = '1.5px solid transparent';
        btnModeDual.style.background = 'transparent';
        btnModeDual.style.color = '#64748b';
        if (wrapSelector) wrapSelector.style.display = 'none';
      }
    }

    function syncTankTabs() {
      if (!tabTank1 || !tabTank2) return;
      const b1 = document.getElementById('badgeVolTank1');
      const b2 = document.getElementById('badgeVolTank2');
      if (state.activeTank === 1) {
        tabTank1.style.border = '2px solid #0284c7';
        tabTank1.style.background = '#f0f9ff';
        tabTank1.style.color = '#0369a1';
        if (b1) b1.style.color = '#0284c7';
        tabTank2.style.border = '1px solid #cbd5e1';
        tabTank2.style.background = '#ffffff';
        tabTank2.style.color = '#64748b';
        if (b2) b2.style.color = '#64748b';
        if (btnCopy) btnCopy.style.display = 'none';
      } else {
        tabTank2.style.border = '2px solid #0284c7';
        tabTank2.style.background = '#f0f9ff';
        tabTank2.style.color = '#0369a1';
        if (b2) b2.style.color = '#0284c7';
        tabTank1.style.border = '1px solid #cbd5e1';
        tabTank1.style.background = '#ffffff';
        tabTank1.style.color = '#64748b';
        if (b1) b1.style.color = '#64748b';
        if (btnCopy) btnCopy.style.display = 'block';
      }
    }

    if (btnModeSingle) {
      btnModeSingle.addEventListener('click', () => {
        state.isDualTank = false;
        state.activeTank = 1;
        syncModeButtons();
        syncTankTabs();
        syncInputsFromState();
        updateAllUI();
      });
    }

    if (btnModeDual) {
      btnModeDual.addEventListener('click', () => {
        state.isDualTank = true;
        syncModeButtons();
        syncTankTabs();
        syncInputsFromState();
        updateAllUI();
      });
    }

    if (tabTank1) {
      tabTank1.addEventListener('click', () => {
        state.activeTank = 1;
        state.currentLevelMm = state.currentLevelMm1 || state.currentLevelMm;
        syncTankTabs();
        syncInputsFromState();
        updateAllUI();
      });
    }

    if (tabTank2) {
      tabTank2.addEventListener('click', () => {
        state.activeTank = 2;
        state.currentLevelMm = state.currentLevelMm2 || state.currentLevelMm;
        syncTankTabs();
        syncInputsFromState();
        updateAllUI();
      });
    }

    if (btnCopy) {
      btnCopy.addEventListener('click', () => {
        const prevSn2 = state.tank2.sensorSn || '';
        state.tank2 = JSON.parse(JSON.stringify(state.tank));
        state.tank2.sensorSn = prevSn2;
        syncInputsFromState();
        updateAllUI();
        showToast('Medidas copiadas de Estanque 1 a Estanque 2 (manteniendo SN de Sensor 2).');
      });
    }

    if (btnShapeRect) {
      btnShapeRect.addEventListener('click', () => {
        const active = getActiveTank();
        active.type = 'rectangular';
        updateShapeButtonsUI();
        updateAllUI();
      });
    }

    if (btnShapeCyl) {
      btnShapeCyl.addEventListener('click', () => {
        const active = getActiveTank();
        active.type = 'cylinder_horizontal';
        active.width = active.height;
        setVal('tankWidth', active.width);
        updateShapeButtonsUI();
        updateAllUI();
      });
    }

    if (btnBothExcel) {
      btnBothExcel.addEventListener('click', exportBothAoooGExcel);
    }

    syncModeButtons();
    syncTankTabs();
    updateShapeButtonsUI();
  }

  function applyFieldCorrection() {
    const tCfg = getActiveTank();
    const dataInput = document.getElementById('inputFieldData');
    const levelInput = document.getElementById('inputFieldLevel');
    const freqInput = document.getElementById('inputFieldFreq');
    const litersInput = document.getElementById('inputFieldLiters');

    let valData = dataInput && dataInput.value !== '' ? Number(dataInput.value) : null;
    const valLevel = levelInput && levelInput.value !== '' ? Number(levelInput.value) : null;
    const valFreq = freqInput && freqInput.value !== '' ? Number(freqInput.value) : null;
    const valLiters = litersInput && litersInput.value !== '' ? Number(litersInput.value) : null;

    if (!valLiters || valLiters <= 0) {
      showToast('Por favor ingresa los litros reales ingresados al estanque.');
      return;
    }

    if (valData === null && valLevel === null && valFreq === null) {
      showToast('Ingresa al menos el Nivel del sensor (mm), el Dato crudo (0–5000) o la Frecuencia (Hz).');
      return;
    }

    // 1. Desactivar temporalmente cualquier corrección posterior previa para medir contra la curva base (geometría + corte + litros sacados)
    tCfg.fieldCorrection = { enabled: false };
    const baseCalc = computeStrappingForConfig(tCfg);
    const baseH = baseCalc.cutH || baseCalc.H;
    const tankH = baseCalc.theoH || baseH;
    const baseTotVol = baseCalc.baseVolume != null ? baseCalc.baseVolume : baseCalc.totalVolume;
    const triFactor = baseCalc.triFactor != null ? baseCalc.triFactor : 1.0;
    const cumVol = baseCalc.cumVol;

    let factorVol = 1.0;
    let factorLevel = 1.0;
    let corrMaxLevel = baseH;
    let oldVolAtRef = null;

    const dataMin = Number(state.sensor.dataMin != null ? state.sensor.dataMin : 0);
    const dataMax = Number(state.sensor.dataMax != null ? state.sensor.dataMax : 5000);
    const freqEmpty = Number(tCfg.freqEmpty != null ? tCfg.freqEmpty : (state.sensor.freqEmpty != null ? state.sensor.freqEmpty : 15000));
    const freqFull = Number(tCfg.freqFull != null ? tCfg.freqFull : (state.sensor.freqFull != null ? state.sensor.freqFull : 10000));

    // Si no ingresó Dato crudo pero sí Frecuencia actual (Hz), derivar frac y Dato crudo con curva capacitiva 1/f
    let fracFromSensor = null;
    if (valData !== null && valData >= dataMin && valData <= dataMax) {
      fracFromSensor = (valData - dataMin) / (dataMax - dataMin);
    } else if (valFreq !== null && valFreq > 0 && freqEmpty > 0 && freqFull > 0 && freqEmpty !== freqFull) {
      const invEmpty = 1 / freqEmpty;
      const invFull = 1 / freqFull;
      const invNow = 1 / valFreq;
      const rawFrac = (invNow - invEmpty) / (invFull - invEmpty);
      fracFromSensor = Math.max(0.005, Math.min(1.0, rawFrac));
      valData = Math.round(dataMin + fracFromSensor * (dataMax - dataMin));
    }

    if (fracFromSensor !== null && fracFromSensor > 0) {
      const baseLevelAtSensor = fracFromSensor * baseH;
      const baseVolAtSensor = getRawVolumeAtHeight(Math.min(tankH, baseLevelAtSensor), cumVol, tankH) * triFactor;
      oldVolAtRef = baseVolAtSensor;

      if (baseVolAtSensor > 0) {
        factorVol = valLiters / baseVolAtSensor;
      }

      // Alinear también la columna Level (mm) si el técnico ingresó el nivel en mm que reporta el sensor
      if (valLevel !== null && valLevel > 0 && baseLevelAtSensor > 0) {
        factorLevel = valLevel / baseLevelAtSensor;
        corrMaxLevel = Math.max(10, Math.round(baseH * factorLevel));
      }
    } else if (valLevel !== null && valLevel > 0) {
      // Solo se ingresó el nivel en mm del sensor + litros reales ingresados
      const baseVolAtLevel = getRawVolumeAtHeight(Math.min(tankH, valLevel), cumVol, tankH) * triFactor;
      oldVolAtRef = baseVolAtLevel;
      if (baseVolAtLevel > 0) {
        factorVol = valLiters / baseVolAtLevel;
      }
    }

    const corrMaxVol = Number((baseTotVol * factorVol).toFixed(1));
    const pctDif = ((factorVol - 1) * 100).toFixed(1);
    const sign = factorVol >= 1 ? '+' : '';
    const refParts = [];
    if (valData !== null) refParts.push(`Dato ${valData}`);
    if (valFreq !== null && valFreq > 0) refParts.push(`${valFreq} Hz`);
    if (valLevel !== null && valLevel > 0) refParts.push(`${valLevel} mm`);
    const refStr = refParts.length ? ` (${refParts.join(' • ')})` : '';
    const beforeStr = oldVolAtRef != null ? `Antes ${oldVolAtRef.toFixed(1)} L → ` : '';
    const summary = `✓ Tabla triangulada${refStr}: ${beforeStr}${valLiters} L (${sign}${pctDif}%) • Nuevo tope: ${corrMaxVol} L / ${corrMaxLevel} mm`;

    tCfg.fieldCorrection = {
      enabled: true,
      inputData: valData,
      inputLevel: valLevel,
      inputFreq: valFreq,
      inputLiters: valLiters,
      factorVol: factorVol,
      factorLevel: factorLevel,
      correctedMaxLevel: corrMaxLevel,
      correctedMaxVol: corrMaxVol,
      summary: summary
    };

    updateAllUI();
    showToast(`Triangulación aplicada (${sign}${pctDif}%): tabla recalculada.`);
  }

  function resetFieldCorrection() {
    const tCfg = getActiveTank();
    tCfg.fieldCorrection = {
      enabled: false,
      inputData: null,
      inputLevel: null,
      inputFreq: null,
      inputLiters: null,
      factorVol: 1.0,
      factorLevel: 1.0,
      correctedMaxLevel: null,
      correctedMaxVol: null,
      summary: ''
    };
    updateAllUI();
    showToast('Ajuste de terreno restablecido a los cálculos teóricos.');
  }

  function syncFieldCorrectionUI() {
    const tCfg = getActiveTank();
    const isDual = state.isDualTank;
    const tankNum = state.activeTank;

    const lblBadge = document.getElementById('lblFieldTankBadge');
    if (lblBadge) {
      lblBadge.innerText = isDual ? `Aplicando a: Estanque ${tankNum} (Sensor ${tankNum})` : 'Aplicando a: Estanque 1';
    }

    const banner = document.getElementById('fieldCorrectionBanner');
    const summaryText = document.getElementById('fieldCorrectionSummaryText');
    const inputData = document.getElementById('inputFieldData');
    const inputLevel = document.getElementById('inputFieldLevel');
    const inputFreq = document.getElementById('inputFieldFreq');
    const inputLiters = document.getElementById('inputFieldLiters');

    const corr = tCfg && tCfg.fieldCorrection;
    if (corr && corr.enabled) {
      if (banner) banner.style.display = 'block';
      if (summaryText) summaryText.innerText = corr.summary || '✓ Corrección de campo activa';
      if (inputData && corr.inputData != null) inputData.value = corr.inputData;
      if (inputLevel && corr.inputLevel != null) inputLevel.value = corr.inputLevel;
      if (inputFreq && corr.inputFreq != null) inputFreq.value = corr.inputFreq;
      if (inputLiters && corr.inputLiters != null) inputLiters.value = corr.inputLiters;
    } else {
      if (banner) banner.style.display = 'none';
      if (inputData) inputData.value = '';
      if (inputLevel) inputLevel.value = '';
      if (inputFreq) inputFreq.value = '';
      if (inputLiters) inputLiters.value = '';
    }
  }

  function initFieldCorrectionControls() {
    const btnApply = document.getElementById('btnApplyFieldCorrection');
    const btnReset = document.getElementById('btnResetFieldCorrection');

    if (btnApply) {
      btnApply.addEventListener('click', applyFieldCorrection);
    }
    if (btnReset) {
      btnReset.addEventListener('click', resetFieldCorrection);
    }
    syncFieldCorrectionUI();
  }

  // ==========================================================================
  // 5. ASISTENTE PASO A PASO (WIZARD 5 PASOS) & TRIANGULACIÓN INICIAL
  // ==========================================================================

  function goToWizardStep(stepNum) {
    const TOTAL_STEPS = 7;
    const clamped = Math.max(1, Math.min(TOTAL_STEPS, Number(stepNum) || 1));

    // Si avanza al Paso 7 (Tabla) y dejó escritos mm con regla + litros sacados sin apretar "Calcular Ajuste", triangular automáticamente
    if (clamped === 7) {
      const tCfg = getActiveTank();
      const hInput = document.getElementById('triPreDrainHeightMm');
      const lInput = document.getElementById('triDrainedLiters');
      const preH = hInput && hInput.value !== '' ? Number(hInput.value) : 0;
      const drainedL = lInput && lInput.value !== '' ? Number(lInput.value) : 0;
      if (preH > 0 && drainedL > 0 && !(tCfg.triangulation && tCfg.triangulation.enabled && tCfg.triangulation.preDrainHeightMm === preH && tCfg.triangulation.drainedLiters === drainedL)) {
        tCfg.triangulation = {
          enabled: true,
          preDrainHeightMm: preH,
          drainedLiters: drainedL,
          theoVolAtHeight: null,
          factor: 1.0
        };
      }
    }

    state.wizardStep = clamped;
    document.body.classList.toggle('wizard-step-3', clamped === 4);

    document.querySelectorAll('.wizard-pane').forEach(pane => {
      const pStep = Number(pane.dataset.step);
      pane.classList.toggle('active', pStep === clamped);
    });

    const btnPrev = document.getElementById('btnWizardPrev');
    const lblPill = document.getElementById('lblWizardStepPill');
    const progressFill = document.getElementById('wizardProgressFill');

    if (btnPrev) btnPrev.disabled = (clamped <= 1);
    if (lblPill) lblPill.innerText = `Paso ${clamped} de ${TOTAL_STEPS}`;
    if (progressFill) progressFill.style.width = `${(clamped / TOTAL_STEPS) * 100}%`;

    updateAllUI();

    // En Paso 4 (Medidas del Estanque) el visor 2D/3D se vuelve visible al hacer scroll: asegurar tamaño exacto del canvas
    if (clamped === 4) {
      requestAnimationFrame(() => {
        resizeCadCanvas();
        window.dispatchEvent(new Event('resize'));
        if (state.viewMode === 'view-3d') {
          updateThreeTank();
        } else {
          renderCad();
        }
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function applyTriangulation() {
    const tCfg = getActiveTank();
    const hInput = document.getElementById('triPreDrainHeightMm');
    const lInput = document.getElementById('triDrainedLiters');

    const preH = hInput && hInput.value !== '' ? Number(hInput.value) : 0;
    const drainedL = lInput && lInput.value !== '' ? Number(lInput.value) : 0;

    if (!preH || preH <= 0 || !drainedL || drainedL <= 0) {
      showToast('Ingresa la altura en mm antes de retirar y los litros retirados.');
      return;
    }

    tCfg.triangulation = {
      enabled: true,
      preDrainHeightMm: preH,
      drainedLiters: drainedL,
      theoVolAtHeight: null,
      factor: 1.0
    };

    updateAllUI();
    const activeCalc = (state.isDualTank && state.activeTank === 2) ? state.calcCache.tank2 : state.calcCache.tank1;
    const pct = (((tCfg.triangulation.factor || 1) - 1) * 100).toFixed(1);
    const sign = (tCfg.triangulation.factor || 1) >= 1 ? '+' : '';
    showToast(`Triangulación aplicada (${sign}${pct}%): Capacidad útil ${activeCalc ? activeCalc.totalVolume : 0} L.`);
  }

  function resetTriangulation() {
    const tCfg = getActiveTank();
    tCfg.triangulation = {
      enabled: false,
      preDrainHeightMm: null,
      drainedLiters: null,
      theoVolAtHeight: null,
      factor: 1.0
    };
    setVal('triPreDrainHeightMm', '');
    setVal('triDrainedLiters', '');
    updateAllUI();
    showToast('Triangulación inicial eliminada.');
  }

  function syncWizardUI() {
    const wrapSn2 = document.getElementById('wrapSensorSn2');
    if (wrapSn2) wrapSn2.style.display = state.isDualTank ? 'block' : 'none';

    const sn1Label = state.tank.sensorSn ? `SN: ${state.tank.sensorSn}` : 'Sensor 1';
    const sn2Label = state.tank2.sensorSn ? `SN: ${state.tank2.sensorSn}` : 'Sensor 2';
    setText('badgeSnTank1', sn1Label);
    setText('badgeSnTank2', sn2Label);

    const activeLabel = state.isDualTank
      ? `Estanque ${state.activeTank} (${state.activeTank === 2 ? sn2Label : sn1Label})`
      : sn1Label;
    setText('lblStepRulerTankTag', activeLabel);
    setText('lblStepCutTankTag', activeLabel);
    setText('lblStep2TankTag', activeLabel);
    setText('lblStep4TankTag', activeLabel);

    // Estado de triangulación en Paso 4 y resumen de altura medida con regla en Paso 2
    const tCfg = getActiveTank();
    const rulerInput = document.getElementById('triPreDrainHeightMm');
    const rulerMm = rulerInput && rulerInput.value !== '' ? Number(rulerInput.value) : (tCfg && tCfg.triangulation && tCfg.triangulation.preDrainHeightMm ? Number(tCfg.triangulation.preDrainHeightMm) : 0);
    setText('lblStep4RulerValue', rulerMm > 0 ? `${rulerMm} mm` : 'Sin ingresar (tanque vacío)');

    const triBox = document.getElementById('triangulationResultBox');
    const triText = document.getElementById('triangulationResultText');
    const activeCalc = (state.isDualTank && state.activeTank === 2) ? state.calcCache.tank2 : state.calcCache.tank1;
    const tri = tCfg && tCfg.triangulation;

    if (triBox && triText) {
      if (tri && tri.enabled && tri.preDrainHeightMm > 0 && tri.drainedLiters > 0) {
        const factor = tri.factor || 1.0;
        const pct = ((factor - 1) * 100).toFixed(1);
        const sign = factor >= 1 ? '+' : '';
        const theoV = tri.theoVolAtHeight != null ? tri.theoVolAtHeight.toFixed(1) : '--';
        const capFinal = activeCalc ? activeCalc.totalVolume.toFixed(1) : '--';
        const hFinal = activeCalc ? activeCalc.H : '--';
        triBox.style.display = 'block';
        triText.innerHTML =
          `A <strong>${tri.preDrainHeightMm} mm</strong>: Geométrico <strong>${theoV} L</strong> vs Retirado <strong>${Number(tri.drainedLiters).toFixed(1)} L</strong>.<br>` +
          `Factor: <strong>${factor.toFixed(4)} (${sign}${pct}%)</strong> • Tope útil: <strong>${capFinal} L</strong> (${hFinal} mm).`;
      } else {
        triBox.style.display = 'none';
      }
    }

    // Resumen en Paso 5
    const sumBox = document.getElementById('wizardSummaryBox');
    if (sumBox) {
      const plateDisplay = (state.vehicle.plate || '').trim().toUpperCase() || 'Sin patente';
      const c1 = state.calcCache.tank1;
      const t1Shape = state.tank.type === 'cylinder_horizontal' ? 'Cilíndrico' : 'Rectangular';
      const t1Cut = state.tank.cutHeightMm ? `${state.tank.cutHeightMm} mm (corte)` : `${c1 ? c1.H : state.tank.height} mm`;
      const t1Tri = (state.tank.triangulation && state.tank.triangulation.enabled) ? 'Sí ✓' : 'No (Teórico)';

      let html = `
        <div class="wizard-summary-row"><span style="color:#64748b;">Patente Vehículo</span><strong>${plateDisplay}</strong></div>
        <div class="wizard-summary-row"><span style="color:#64748b;">Sensor 1 (SN)</span><strong>${state.tank.sensorSn || 'No ingresado'}</strong></div>
        <div class="wizard-summary-row"><span style="color:#64748b;">Hz Vacío / Lleno (S1)</span><strong>${state.tank.freqEmpty || 15000} / ${state.tank.freqFull || 10000} Hz</strong></div>
        <div class="wizard-summary-row"><span style="color:#64748b;">Tanque 1 (${t1Shape})</span><strong>${t1Cut} • ${c1 ? c1.totalVolume.toFixed(1) : '0.0'} L</strong></div>
        <div class="wizard-summary-row"><span style="color:#64748b;">Triangulación S1</span><strong style="color:${(state.tank.triangulation && state.tank.triangulation.enabled) ? '#15803d' : '#64748b'};">${t1Tri}</strong></div>
      `;

      if (state.isDualTank && state.calcCache.tank2) {
        const c2 = state.calcCache.tank2;
        const t2Shape = state.tank2.type === 'cylinder_horizontal' ? 'Cilíndrico' : 'Rectangular';
        const t2Cut = state.tank2.cutHeightMm ? `${state.tank2.cutHeightMm} mm (corte)` : `${c2.H} mm`;
        const t2Tri = (state.tank2.triangulation && state.tank2.triangulation.enabled) ? 'Sí ✓' : 'No (Teórico)';
        html += `
          <div class="wizard-summary-row" style="margin-top:4px; border-top:1px solid #cbd5e1; padding-top:6px;"><span style="color:#0369a1; font-weight:700;">Sensor 2 (SN)</span><strong>${state.tank2.sensorSn || 'No ingresado'}</strong></div>
          <div class="wizard-summary-row"><span style="color:#64748b;">Hz Vacío / Lleno (S2)</span><strong>${state.tank2.freqEmpty || 15000} / ${state.tank2.freqFull || 10000} Hz</strong></div>
          <div class="wizard-summary-row"><span style="color:#64748b;">Tanque 2 (${t2Shape})</span><strong>${t2Cut} • ${c2.totalVolume.toFixed(1)} L</strong></div>
          <div class="wizard-summary-row"><span style="color:#64748b;">Triangulación S2</span><strong style="color:${(state.tank2.triangulation && state.tank2.triangulation.enabled) ? '#15803d' : '#64748b'};">${t2Tri}</strong></div>
          <div class="wizard-summary-row" style="border-top:1px solid #93c5fd; padding-top:6px;"><span style="color:#1e3a8a; font-weight:800;">Total Combinado</span><strong style="color:#1d4ed8; font-size:0.9rem;">${state.calcCache.totalVolumeCombined.toFixed(1)} L</strong></div>
        `;
      }
      sumBox.innerHTML = html;
    }

    const fileNameInput = document.getElementById('inputExportFileName');
    if (fileNameInput && !state.customFileNameEdited && document.activeElement !== fileNameInput) {
      fileNameInput.value = buildExportBaseName('single');
    }

    const btnWizExcel = document.getElementById('btnWizardExportExcel');
    if (btnWizExcel) {
      btnWizExcel.innerText = state.isDualTank
        ? `📥 Descargar Excel Sensor ${state.activeTank} (.xlsx)`
        : '📥 Descargar Excel AoooG (95 Puntos)';
    }

    const btnWizBoth = document.getElementById('btnWizardExportBoth');
    if (btnWizBoth) {
      btnWizBoth.style.display = state.isDualTank ? 'inline-flex' : 'none';
    }
  }

  function initWizardControls() {
    // Botones "Continuar →" en cada paso
    document.querySelectorAll('[data-wizard-goto]').forEach(btn => {
      btn.addEventListener('click', () => {
        goToWizardStep(Number(btn.dataset.wizardGoto) || 1);
      });
    });

    const btnPrev = document.getElementById('btnWizardPrev');
    if (btnPrev) btnPrev.addEventListener('click', () => goToWizardStep((state.wizardStep || 1) - 1));

    // Nombre editable del archivo en Paso 5
    const fileNameInput = document.getElementById('inputExportFileName');
    if (fileNameInput) {
      fileNameInput.addEventListener('input', (e) => {
        const val = String(e.target.value || '').trim();
        state.customFileName = val;
        state.customFileNameEdited = val.length > 0;
      });
    }

    // Paso 1: Patente y N° de Serie
    const plateInput = document.getElementById('vehPlate');
    if (plateInput) {
      plateInput.addEventListener('input', (e) => {
        const clean = String(e.target.value || '').toUpperCase();
        state.vehicle.plate = clean;
        syncWizardUI();
      });
    }

    const sn1Input = document.getElementById('sensorSn1');
    if (sn1Input) {
      sn1Input.addEventListener('input', (e) => {
        state.tank.sensorSn = String(e.target.value || '').trim();
        syncWizardUI();
      });
    }

    const sn2Input = document.getElementById('sensorSn2');
    if (sn2Input) {
      sn2Input.addEventListener('input', (e) => {
        state.tank2.sensorSn = String(e.target.value || '').trim();
        syncWizardUI();
      });
    }

    // Paso 2: Altura del sensor cortado
    const cutInput = document.getElementById('sensorCutHeightMm');
    if (cutInput) {
      cutInput.addEventListener('input', (e) => {
        const val = e.target.value !== '' ? Number(e.target.value) : null;
        getActiveTank().cutHeightMm = (val && val > 0) ? val : null;
        updateAllUI();
      });
    }

    // Paso 4: Triangulación inicial
    const btnTriApply = document.getElementById('btnApplyTriangulation');
    const btnTriReset = document.getElementById('btnResetTriangulation');
    if (btnTriApply) btnTriApply.addEventListener('click', applyTriangulation);
    if (btnTriReset) btnTriReset.addEventListener('click', resetTriangulation);

    // Paso 5: Descargas directas y salto a recalibración posterior
    const btnWizExcel = document.getElementById('btnWizardExportExcel');
    const btnWizBoth = document.getElementById('btnWizardExportBoth');
    const btnWizRecal = document.getElementById('btnWizardGoRecalibrate');
    if (btnWizExcel) btnWizExcel.addEventListener('click', exportAoooGExcel);
    if (btnWizBoth) btnWizBoth.addEventListener('click', exportBothAoooGExcel);
    if (btnWizRecal) {
      btnWizRecal.addEventListener('click', () => {
        const panel = document.getElementById('panelFieldRecalibration');
        if (panel) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const lit = document.getElementById('inputFieldLiters');
          if (lit) setTimeout(() => lit.focus(), 350);
        }
      });
    }

    goToWizardStep(1);
  }

  function applyTextura() {
    const activeT = getActiveTank();
    const lvl = Number(activeT.texturaLevel) || 50;
    const f = 0.5 + (lvl - 10) * (1.0 / 80);

    activeT.cinchasCount = 2; // Asumiendo siempre 2 cintas estándar
    activeT.cinchasWidth = 70;
    activeT.cinchasDepth = Math.round(25 * f);

    const lbl = document.getElementById('lblTexturaLevel');
    if (lbl) {
      if (lvl <= 30) {
        lbl.innerText = 'Leve / Menos (' + lvl + '%)';
        lbl.style.background = '#f1f5f9';
        lbl.style.color = '#475569';
      } else if (lvl >= 70) {
        lbl.innerText = 'Marcada / Más (' + lvl + '%)';
        lbl.style.background = '#fef3c7';
        lbl.style.color = '#b45309';
      } else {
        lbl.innerText = 'Normal (Medio)';
        lbl.style.background = '#e0f2fe';
        lbl.style.color = '#0284c7';
      }
    }
  }

  function syncRecovecosUI() {
    const badge = document.getElementById('badgeRecovecosState');
    const panel = document.getElementById('panelRecovecos');
    const btn = document.getElementById('btnToggleRecovecos');
    const sliderTextura = document.getElementById('sliderTexturaRecoveco');

    if (sliderTextura) {
      sliderTextura.value = state.tank.texturaLevel || 50;
    }
    applyTextura();

    if (state.tank.hasRecovecos) {
      if (badge) {
        badge.innerText = 'ACTIVO / ON';
        badge.style.background = '#16a34a';
        badge.style.color = '#ffffff';
      }
      if (btn) {
        btn.style.borderColor = '#16a34a';
        btn.style.background = '#f0fdf4';
      }
      if (panel) panel.style.display = 'block';
    } else {
      if (badge) {
        badge.innerText = 'OFF';
        badge.style.background = '#e2e8f0';
        badge.style.color = '#64748b';
      }
      if (btn) {
        btn.style.borderColor = '#94a3b8';
        btn.style.background = '#f8fafc';
      }
      if (panel) panel.style.display = 'none';
    }
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  window.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    initCadCanvas();
    syncInputsFromState();
    toggleGeometrySubsections();
    updateAllUI();
  });

})();