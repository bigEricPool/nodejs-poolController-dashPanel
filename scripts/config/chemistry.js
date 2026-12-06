(function ($) {
    $.widget('pic.configChemistry', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            el[0].getREMServers = function () { return self.getREMServers(); };
        },
        getREMServers: function () {
            var self = this, o = self.options, el = self.element;
            try {
                return new Promise((resolve, reject) => {
                    $.getApiService('/config/options/rem', null, function (opts, status, xhr) {
                        resolve(opts);
                    });
                });
            } catch (err) { console.log(err); }
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.addClass('picConfigCategory');
            el.addClass('cfgChemControllers');
            var chlorOpts;
            var chemOpts;
            var doserOpts;
            var pnl = $('<div></div>').addClass('pnlControllers').appendTo(el);
            $.getApiService('/config/options/chlorinators', null, 'Loading Options...', function (opts, status, xhr) {
                console.log(opts);
                chlorOpts = opts;
                for (var i = 0; i < opts.chlorinators.length; i++) {
                    $('<div></div>').appendTo(pnl).pnlChlorinatorConfig(opts)[0].dataBind(opts.chlorinators[i]);
                }
            });
            $.getApiService('/config/options/chemControllers', null, 'Loading Options...', function (opts, status, xhr) {
                chemOpts = opts;
                var standaloneSupported = typeof opts.intellichemStandaloneSupported !== 'undefined'
                    ? makeBool(opts.intellichemStandaloneSupported)
                    : (($('body').attr('data-controllertype') || '').toLowerCase() === 'nixie');
                var standaloneEnabledMessage = 'Standalone mode keeps IntelliChem communication active even when the pool body is off. Use for Intellichem-only systems.';
                var standaloneUnsupportedMessage = 'Standalone mode is only available when Nixie directly controls IntelliChem.';
                for (var i = 0; i < opts.controllers.length; i++) {
                    $('<div></div>').appendTo(pnl).pnlChemControllerConfig(opts)[0].dataBind(opts.controllers[i]);
                }
                var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(el);
                var btnAdd = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Add Controller', icon: '<i class="fas fa-plus" ></i>' });
                btnAdd.on('click', function (e) {
                    var dlg = $.pic.modalDialog.createDialog('dlgSelectControllerType', {
                        message: 'Select a Controller Type',
                        width: '500px',
                        height: 'auto',
                        title: 'New Controller Type',
                        position: { my: "center bottom", at: "center top", of: el },
                        buttons: [{
                            text: 'Cancel', icon: '<i class="far fa-window-close"></i>',
                            click: function () { $.pic.modalDialog.closeDialog(this); }
                        }]
                    });
                    var line = $('<div></div>').appendTo(dlg);
                    $('<div></div>').appendTo(line).addClass('status-text').css({ padding: '.5rem' }).text('Select the type of chemistry equipment you would like to add.  If selecting a chemistry controller like IntelliChem select a sub-type from the dropdown.');
                    line = $('<div></div>').appendTo(dlg);
                    $('<hr></hr>').appendTo(line);
                    line = $('<div></div>').css({ textAlign: 'center' }).appendTo(dlg);
                    var divSelection = $('<div></div>').addClass('picButton').addClass('chemController-type').addClass('chlorinator').addClass('btn').css({ width: '157px', height: '97px', verticalAlign: 'middle' })
                        .appendTo(line)
                        .on('mouseover', function (e) {
                            $(e.currentTarget).addClass('button-hover');
                        })
                        .on('mouseout', function (e) {
                            $(e.target).removeClass('button-hover');
                        })
                        .on('mousedown', function (e) {
                            $(e.currentTarget).addClass('button-active');
                        })
                        .on('mouseup', function (e) {
                            $(e.currentTarget).removeClass('button-active');
                        })
                        .on('click', function (e) {
                            var btn = $(e.currentTarget);
                            if (btn.hasClass('disabled')) return;
                            if (dataBinder.checkRequired(btn)) {
                                var data = dataBinder.fromElement(btn);
                                var master = typeof data.master === 'undefined' ? 0 : data.master;
                                var divChlorinator = $('<div></div>').appendTo(pnl).pnlChlorinatorConfig(chlorOpts);
                                divChlorinator[0].dataBind({
                                    id: -1,
                                    name: 'IntelliChlor' + (el.find('div.cfgChlorinator').length),
                                    poolSetpoint: 50,
                                    spaSetpoint: 10,
                                    superChlorHours: 8,
                                    master: master,
                                    body: 0,
                                    model: 0,
                                    saltTarget: 3400
                                });
                                divChlorinator.find('div.picAccordian:first').each(function () { this.expanded(true); });
                                $.pic.modalDialog.closeDialog(dlg[0]);
                            }
                        });
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).append('<i class="fas fa-soap" style="font-size:30pt;"></i>');
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).text('Chlorinator');
                    let totalInternal = el.find('div.picConfigCategory.cfgChlorinator[data-master!=2]').length;
                    var chlorTypes = [];
                    for (var i = 0; i < chlorOpts.equipmentMasters.length; i++) {
                        console.log(chlorOpts.equipmentMasters[i].name);
                        switch (chlorOpts.equipmentMasters[i].name) {
                            case 'none':
                            case 'unknown':
                                break;
                            case 'ocp':
                                if (totalInternal < chlorOpts.maxChlorinators) {
                                    chlorTypes.push(chlorOpts.equipmentMasters[i]);
                                    chlorTypes[chlorTypes.length - 1].desc = $('.picModelData').first().text();
                                }
                                break;
                            case 'ncp':
                                chlorTypes.push(chlorOpts.equipmentMasters[i]);
                                chlorTypes[chlorTypes.length - 1].desc = chlorOpts.equipmentMasters[i].desc.split(' ')[0];
                                break;
                            case 'ext':
                                chlorTypes.push(chlorOpts.equipmentMasters[i]);
                                chlorTypes[chlorTypes.length - 1].desc = chlorOpts.equipmentMasters[i].desc.split(' ')[0];
                                break;
                            default:
                                break;
                        }
                    }
                    if (chlorTypes.length === 0) {
                        divSelection.addClass('disabled');
                        $('<div></div>').css({ textAlign: 'center', fontSize: '8pt' }).appendTo(divSelection).text('Max Chlorinators Added');
                    }
                    else {
                        $('<div></div>').appendTo(divSelection).pickList({
                            required: true,
                            binding: 'master',
                            style: { textAlign: 'left' },
                            bindColumn: 0, displayColumn: 2, labelText: 'Chlorinator Type<br/>',
                            columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Master', style: { whiteSpace: 'nowrap' } }],
                            items: chlorTypes, inputAttrs: { style: { width: '7rem' } }, labelAttrs: { style: { width: '0px', visibility: 'hidden' } }
                        }).on('mouseover', function (e) {
                            divSelection.removeClass('button-hover');
                            e.stopPropagation();
                        }).on('mousedown', function (e) {
                            e.stopImmediatePropagation();
                        });
                    }
                    divSelection = $('<div></div>').addClass('picButton').addClass('chemController-type').addClass('chemController').addClass('btn').css({ width: '157px', height: '97px', verticalAlign: 'middle' })
                        .appendTo(line)
                        .on('mouseover', function (e) {
                            $(e.currentTarget).addClass('button-hover');
                        })
                        .on('mouseout', function (e) {
                            $(e.target).removeClass('button-hover');
                        })
                        .on('mousedown', function (e) {
                            $(e.currentTarget).addClass('button-active');
                        })
                        .on('mouseup', function (e) {
                            $(e.currentTarget).removeClass('button-active');
                        })
                        .on('click', function (e) {
                            var btn = $(e.currentTarget);
                            if (dataBinder.checkRequired(btn)) {
                                var data = dataBinder.fromElement(btn);
                                var type = chemOpts.types.find(elem => elem.val === data.type);
                                var cm = el.find('div.cfgChemController[data-controllertype=' + type.val + ']');
                                switch (type.name) {
                                    case 'intellichem':
                                        if (el.find('div.cfgChemController[data-controllertype=' + type.val + ']').length >= chemOpts.maxChemControllers) {
                                            $('<div></div>').appendTo(btn.find('div.picPickList')).fieldTip({
                                                message: '<div>Only' + chemOpts.maxChemControllers + ' IntelliChem controller(s)</div><div>are supported by your Panel.</div>'
                                            });
                                            return;
                                        }
                                        break;
                                }
                                var divController = $('<div></div>').appendTo(pnl).pnlChemControllerConfig(opts);
                                var cc = {
                                    id: -1,
                                    type: type.val,
                                    name: type.desc + (el.find('div.cfgChemController[data-controllertype=' + type.val + ']').length + 1),
                                    alkalinity: 25,
                                    calciumHardness: 25,
                                    cyanuricAcid: 0,
                                    siCalcType: 0,
                                    body: 0,
                                    lsiRange: { enabled: true, low: -0.5, high: 0.5 }

                                };
                                switch (type.name) {
                                    case 'rem':
                                        cc.lsiRange = { enabled: true, low: -0.5, high: 0.5 };
                                        cc.ph = { dosingMethod: 0, flowReadingsOnly: true, tolerance: { enabled: true, low: 7.2, high: 7.6 }, phSupply: 1, acidType: 5, tank: { alarmEmptyEnabled: true, alarmEmptyLevel: 20 } };
                                        cc.orp = { dosingMethod: 0, flowReadingsOnly: true, tolerance: { enabled: true, low: 650, high: 800 }, phLockout: 7.8, tank: { alarmEmptyEnabled: true, alarmEmptyLevel: 20 }, chlorDosingMethod: 0 };
                                        break;
                                    case 'intellichem':
                                        cc.name = 'IntelliChem';
                                        cc.address = 144;
                                        cc.intellichemStandalone = standaloneSupported && !!data.intellichemStandalone;
                                        cc.ph = { setpoint: 7.4, dosingMethod: 0, flowReadingsOnly: true, tolerance: { enabled: true, low: 7.2, high: 7.6 }, phSupply: 1, acidType: 5, tank: { alarmEmptyEnabled: true, alarmEmptyLevel: 20 } };
                                        cc.orp = { setpoint: 750, dosingMethod: 0, flowReadingsOnly: true, tolerance: { enabled: true, low: 650, high: 800 }, phLockout: 7.8, tank: { alarmEmptyEnabled: true, alarmEmptyLevel: 20 } };
                                        break;
                                }
                                divController[0].dataBind(cc);
                                divController.find('div.picAccordian:first').each(function () { this.expanded(true); });
                                $.pic.modalDialog.closeDialog(dlg[0]);
                            }
                        });
                    var chemTypes = [];
                    for (var j = 0; j < chemOpts.types.length; j++) {
                        //console.log(chemOpts.types[j].name);
                        switch (chemOpts.types[j].name) {
                            case 'none':
                            case 'unknown':
                                break;
                            default:
                                chemTypes.push(chemOpts.types[j]);
                                break;
                        }
                    }
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).append('<i class="fas fa-flask" style="font-size:30pt;"></i>');
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).text('Chem Controller');
                    var chemTypePick = $('<div></div>').appendTo(divSelection).pickList({
                        required: true,
                        style: { textAlign: 'left' },
                        bindColumn: 0, displayColumn: 2, labelText: 'Chem Controller Type<br/>', binding: 'type',
                        columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Type', style: { whiteSpace: 'nowrap' } }],
                        items: chemTypes, inputAttrs: { style: { width: '7rem' } }, labelAttrs: { style: { width: '0px', visibility: 'hidden' } }
                    }).on('mouseover', function (e) {
                        divSelection.removeClass('button-hover');
                        e.stopPropagation();
                    }).on('mousedown', function (e) {
                        e.stopImmediatePropagation();
                    });
                    var standaloneOpt = $('<div></div>').appendTo(divSelection).checkbox({
                        labelText: 'Intellichem Standalone',
                        binding: 'intellichemStandalone'
                    }).css({ marginTop: '.25rem', textAlign: 'left' })
                      .on('mousedown', function (e) { e.stopImmediatePropagation(); })
                      .on('click', function (e) { e.stopPropagation(); })
                      .hide();
                    var standaloneInfo = $('<span></span>').appendTo(divSelection)
                        .css({ marginLeft: '.35rem', cursor: 'help', display: 'none' })
                        .append('<i class="fas fa-info-circle"></i>');
                    var updateStandaloneOption = function (selectedType) {
                        var isIntellichem = typeof selectedType !== 'undefined' && selectedType !== null && selectedType.name === 'intellichem';
                        if (!isIntellichem || !standaloneSupported) {
                            standaloneOpt.hide();
                            standaloneInfo.hide();
                            if (standaloneOpt[0] && typeof standaloneOpt[0].val === 'function') standaloneOpt[0].val(false);
                            return;
                        }
                        standaloneOpt.show();
                        standaloneInfo.show();
                        if (standaloneOpt[0] && typeof standaloneOpt[0].disabled === 'function') standaloneOpt[0].disabled(false);
                    };
                    chemTypePick.on('selchanged', function (evt) { updateStandaloneOption(evt.newItem); });
                    divSelection = $('<div></div>').addClass('picButton').addClass('chemController-type').addClass('chemDoser').addClass('btn').css({ width: '157px', height: '97px', verticalAlign: 'middle' })
                        .appendTo(line)
                        .on('mouseover', function (e) { $(e.currentTarget).addClass('button-hover'); })
                        .on('mouseout', function (e) { $(e.target).removeClass('button-hover'); })
                        .on('mousedown', function (e) { $(e.currentTarget).addClass('button-active'); })
                        .on('mouseup', function (e) { $(e.currentTarget).removeClass('button-active'); })
                        .on('click', function (e) {
                            var btn = $(e.currentTarget);
                            if (dataBinder.checkRequired(btn)) {
                                var data = dataBinder.fromElement(btn);
                                var divController = $('<div></div>').appendTo(pnl).pnlChemDoserConfig(opts);
                                var cc = {
                                    id: -1,
                                    name: 'Chem Doser ' + (el.find('div.cfgChemDoser').length),
                                    body: 0
                                };
                                divController[0].dataBind(cc);
                                divController.find('div.picAccordian:first').each(function () { this.expanded(true); });
                                $.pic.modalDialog.closeDialog(dlg[0]);
                            }
                        });
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).append('<i class="fas fa-syringe" style="font-size:30pt;"></i>');
                    $('<div></div>').css({ textAlign: 'center' }).appendTo(divSelection).text('Chem Doser');
                    dlg.css({ overflow: 'visible' });

                });
            });
            $.getApiService('/config/options/chemDosers', null, 'Loading Options...', function (opts, status, xhr) {
                console.log(opts);
                doserOpts = opts;
                for (var i = 0; i < opts.dosers.length; i++) {
                    $('<div></div>').appendTo(pnl).pnlChemDoserConfig(opts)[0].dataBind(opts.dosers[i]);
                }
            });
            // The pool's PoolMath share: njsPC reads the pool's log history from it (cell usage before the output log began, the pool volume).
            $('<div></div>').appendTo(el).pnlPoolMathConfig({});
            // Writing SWG % changes to the owner's PoolMath log.
            $('<div></div>').appendTo(el).pnlPoolMathSwgLog({});

            // SWG Assist: companion panel that recommends (and, on confirmation, applies)
            // a SWG% from PoolMath logs. Independent of the Chlorinator/ChemController/
            // ChemDoser panels above -- it does not replace or disable any of them.
            $('<div></div>').appendTo(el).pnlAutoSwgConfig({});
        }
    });
    $.widget('pic.pnlPoolMathConfig', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            $.getApiService('/config/poolMath', null, function (cfg, status, xhr) {
                if (cfg && typeof cfg === 'object') self.dataBind(cfg);
            });
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.empty();
            el.addClass('picConfigCategory cfgPoolMath');
            var acc = $('<div></div>').appendTo(el).accordian({
                columns: [{ binding: 'title', glyph: 'fas fa-book', style: { width: '14rem' } }, { binding: 'status', glyph: '', style: {} }]
            });
            var cols = acc[0].columns();
            cols[0].elText().text('PoolMath History');
            var pnl = acc.find('div.picAccordian-contents');
            var line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).inputField({ labelText: 'Share Code', binding: 'shareCode', inputAttrs: { maxlength: 200, style: { width: '12rem' } }, labelAttrs: { style: { width: '5.9rem' } } })
                .attr('title', 'The code from your PoolMath share link (poolmath.app/share/<code>). Leave it empty to read nothing from PoolMath.');
            // Opens the share page PoolMath's history is read from, in a new tab; follows the code as it is typed.
            self._elShareLink = $('<a target="_blank" rel="noopener noreferrer"></a>').appendTo(line).css({ marginLeft: '.5rem', fontSize: '.85em', whiteSpace: 'nowrap' })
                .html('<i class="fas fa-external-link-alt"></i> Open in PoolMath').attr('title', 'Open your PoolMath share page in a new tab.');
            line.find('div[data-bind=shareCode] input').on('input change keyup', function () { self._setShareLink($(this).val()); });
            self._setShareLink('');
            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).inputField({ labelText: 'Pool Name', binding: 'poolName', inputAttrs: { maxlength: 60, style: { width: '12rem' } }, labelAttrs: { style: { width: '5.9rem' } } })
                .attr('title', 'The pool\'s name in PoolMath, when the share has more than one pool. Empty means the first pool.');
            self._elStatus = $('<div></div>').appendTo(pnl).css({ fontSize: '.85em', color: '#666', margin: '.3rem 0 .3rem 6.2rem' }).hide();
            // PoolMath's pool name and volume against the body: a note when they agree, a warning (and, on Nixie, a copy button) when not.
            self._elVolume = $('<div></div>').appendTo(pnl).css({ fontSize: '.85em', margin: '0 0 .3rem 6.2rem' }).hide();
            // Of Interest: which kinds of PoolMath data are shown as history. Everything PoolMath sends is kept whatever is ticked here.
            self._elInterest = $('<div class="cfgPoolMathInterest"></div>').appendTo(pnl).css({ margin: '.3rem 0 .3rem 6.2rem', fontSize: '.85em' }).hide();
            var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(pnl);
            var btnRefresh = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Refresh Now', icon: '<i class="fas fa-sync-alt"></i>' })
                .attr('title', 'Read the newest entries from PoolMath now (njsPC also reads them on its own every 45 minutes).');
            btnRefresh.on('click', function (e) {
                $.putApiService('/state/poolMath/refresh', {}, 'Reading PoolMath...', function (r, status, xhr) {
                    var msg = '';
                    if (r && r.error) msg = 'PoolMath could not be read: ' + r.error;
                    else if (r && r.fresh === false) msg = 'PoolMath was read ' + new Date(r.ranAt).toLocaleTimeString([], { timeStyle: 'short' }) + '; that read is the newest.';
                    else if (r && r.topUp) msg = 'Read PoolMath: ' + r.topUp.added + ' new, ' + r.topUp.updated + ' changed, ' + r.topUp.removed + ' removed.';
                    else if (r && r.sync) msg = 'Read PoolMath: ' + r.sync.total + ' entries archived.';
                    self._refreshMessage = msg;
                    self._loadStatus(self._cfg);
                });
            });
            var btnSave = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Save PoolMath', icon: '<i class="fas fa-save"></i>' });
            btnSave.on('click', function (e) {
                var v = dataBinder.fromElement(pnl);
                var obj = { shareCode: v.shareCode || '', poolName: v.poolName || '' };
                var kinds = self._interestKinds();
                if (kinds) obj.historyKinds = kinds;
                $.putApiService('/config/poolMath', obj, 'Saving PoolMath...', function (c, status, xhr) {
                    self.dataBind(c);
                });
            });
            // The PoolMath history as a list (FC, water temperature, CYA, liquid chlorine, SWG %), with CSV/JSON export; see $.pic.autoSwgHistory in autoSwg.js.
            if ($.pic.autoSwgHistory) {
                var btnHistory = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Display History', icon: '<i class="fas fa-history"></i>' })
                    .attr('title', 'Lists the PoolMath history read from the share code (FC, water temperature, CYA, liquid chlorine and SWG %), with the local SWG % log when SWG Assist is used, and exports it as CSV or JSON.');
                btnHistory.on('click', function (e) { $.pic.autoSwgHistory.show(); });
            }
            self._buildWaterLog(pnl);
        },
        // Water changes, logged here (in njsPC) until PoolMath can log them: water added (a hose, a fill, an exchange to lower CH) dilutes everything;
        // water removed (pumped down) lowers the level only. The SWG Assist Model Bench reads them in its water balance (GET/POST/DELETE
        // /state/autoSwg/bench/water); an njsPC without the bench answers 404 and the section stays hidden.
        _buildWaterLog: function (pnl) {
            var self = this;
            var sec = $('<div></div>').appendTo(pnl).css({ margin: '.8rem 0 .3rem 0', borderTop: '1px solid rgba(128,128,128,.3)', paddingTop: '.5rem' }).hide();
            self._elWater = sec;
            $('<div></div>').appendTo(sec).css({ fontWeight: 'bold' }).text('Water Changes (kept in njsPC until PoolMath can log them)');
            $('<div></div>').appendTo(sec).css({ fontSize: '.85em', color: '#666', margin: '.15rem 0 .35rem 0' })
                .text('Inches of depth, roughly. Added water (a hose, a fill, an exchange to lower CH) dilutes salt, CYA, CH, TA and FC; water pumped out only lowers the level. Rain and evaporation are worked out from the weather station.');
            $('<div></div>').appendTo(sec).css({ fontSize: '.85em', color: '#666', margin: '0 0 .35rem 0' })
                .text('Level readings: pick a mark (a tile line, the skimmer mouth) and log the water against it, + above, - below, in inches. Readings across a few dry days fit the evaporation; readings before and after rain fit how much of the rain reaches the pool (the deck or a roof draining in).');
            self._elWaterLevel = $('<div></div>').appendTo(sec).css({ fontSize: '.85em', color: '#666', margin: '.15rem 0 .35rem 0' });
            var line = $('<div></div>').appendTo(sec).css({ display: 'flex', flexWrap: 'wrap', gap: '.4rem', alignItems: 'center' });
            var nowLocal = function () { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
            var inWhen = $('<input type="datetime-local"></input>').appendTo(line).val(nowLocal()).attr('title', 'When the water was added or removed, or the level read (roughly).');
            // no kind is picked until you pick one (2026-12-06: level readings went in as Added water, because Added was the default)
            var selKind = $('<select></select>').appendTo(line);
            $('<option value=""></option>').text('Choose...').appendTo(selKind);
            $('<option value="add"></option>').text('Added').appendTo(selKind);
            $('<option value="remove"></option>').text('Removed').appendTo(selKind);
            $('<option value="level"></option>').text('Level reading').appendTo(selKind);
            var inInches = $('<input type="number" min="0.1" max="60" step="0.1"></input>').appendTo(line).css({ width: '4.5rem' }).attr('placeholder', 'inches');
            // a level reading is signed (against your mark); added and removed water is above 0
            selKind.on('change', function () {
                if (selKind.val() === 'level') inInches.attr({ min: -36, max: 36, step: 0.05, placeholder: '+/- in' }).attr('title', 'The water against your mark: + above it, - below it (inches).');
                else inInches.attr({ min: 0.1, max: 60, step: 0.1, placeholder: 'inches' }).attr('title', '');
            });
            $('<span></span>').appendTo(line).text('in');
            var inNote = $('<input type="text" maxlength="200"></input>').appendTo(line).css({ width: '12rem' }).attr('placeholder', 'note (optional)');
            var btnAdd = $('<div></div>').appendTo(line).actionButton({ text: 'Log It', icon: '<i class="fas fa-plus"></i>' });
            btnAdd.on('click', function () {
                var inches = parseFloat(inInches.val());
                var t = new Date(inWhen.val());
                var isLevel = selKind.val() === 'level';
                elErr.hide(); elOk.hide();
                if (!selKind.val()) { elErr.text('Choose what it is: water Added, water Removed, or a Level reading.').show(); return; }
                if (isNaN(t.getTime())) { elErr.text('Give the date and time.').show(); return; }
                // a time ahead of now is a slip (PM for AM, the wrong day): the bench would ignore the entry until then
                if (t.getTime() > Date.now() + 10 * 60000) { elErr.text('That time is in the future (' + t.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) + '). Check the day and AM/PM.').show(); return; }
                if (isLevel && (isNaN(inches) || Math.abs(inches) > 36)) { elErr.text('Give the level against your mark in inches (+ above, - below, at most 36).').show(); return; }
                if (!isLevel && (!(inches > 0) || inches > 60)) { elErr.text('Give the date and time and the inches (above 0, at most 60).').show(); return; }
                var body = isLevel ? { t: t.toISOString(), kind: 'level', level: inches, note: inNote.val() || undefined } : { t: t.toISOString(), kind: selKind.val(), inches: inches, note: inNote.val() || undefined };
                $.postApiService('/state/autoSwg/bench/water', body, isLevel ? 'Logging the level reading...' : 'Logging the water change...', function () {
                    // say what went in, then start the next entry from scratch: no kind, the time now
                    elOk.text('Logged: ' + (isLevel ? 'Level reading ' + (inches >= 0 ? '+' : '') + inches + ' in' : (body.kind === 'add' ? 'Added ' : 'Removed ') + inches + ' in')
                        + ' at ' + t.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) + '.').show();
                    inInches.val(''); inNote.val(''); selKind.val('').trigger('change'); inWhen.val(nowLocal());
                    self._loadWater();
                });
            });
            var elErr = $('<div></div>').appendTo(sec).css({ color: '#c0392b', fontSize: '.85em' }).hide();
            var elOk = $('<div></div>').appendTo(sec).css({ color: '#2e7d32', fontSize: '.85em' }).hide();
            self._elWaterList = $('<div></div>').appendTo(sec).css({ margin: '.35rem 0', fontSize: '.9em' });
            self._loadWater();
        },
        _loadWater: function () {
            var self = this;
            if (!self._elWater) return;
            // a GET with no error popup: an njsPC without the bench has no such route, and the section then stays hidden
            var useProxy = makeBool($('body').attr('data-apiproxy'));
            var url = (useProxy ? '/njsPC' : $('body').attr('data-apiserviceurl')) + '/state/autoSwg/bench/water?days=14';
            if (url.startsWith('/')) url = url.substring(1);
            jQuery.ajax({ url: url, type: 'GET', dataType: 'json', error: function () { self._elWater.hide(); }, success: function (w) {
                if (!w || typeof w !== 'object') return;
                self._elWater.show();
                var r2 = function (x) { return typeof x === 'number' ? (Math.round(x * 10) / 10).toFixed(1) : '--'; };
                if (w.note) self._elWaterLevel.text(w.note);
                else {
                    var evap = 0, rain = 0;
                    (w.days || []).slice(-7).forEach(function (d) { evap += d.evap || 0; rain += d.rain || 0; });
                    var when = function (x) { return new Date(x).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }); };
                    var txt = 'Last 7 days: rain ' + r2(rain) + ' in, evaporation ' + r2(evap) + ' in. Level now ' + (w.levelNow >= 0 ? '+' : '') + r2(w.levelNow) + ' in '
                        + (w.levelFrom === 'mark' ? 'against your mark (from the last level reading on)' : 'against where the record starts (log a level reading to measure against your mark)')
                        + (typeof w.spillInches === 'number' ? ' (water goes over the deck at +' + r2(w.spillInches) + ')' : '') + '.';
                    // the skimmer (its top against your mark, under the bench geometry): above it the skimmer stops skimming
                    if (w.overSkimmer) txt += ' ABOVE THE SKIMMER TOP (+' + w.skimmerTopIn + ' in): it is not skimming; take some water out.';
                    if (w.forecastAt) txt += ' Next 7 days from the forecast: highest ' + (w.aheadMax >= 0 ? '+' : '') + r2(w.aheadMax) + ' in' + (w.spillAhead ? ', OVER THE DECK from ' + when(w.spillAhead) : '')
                        + (w.skimmerAhead ? ', ABOVE THE SKIMMER TOP (+' + w.skimmerTopIn + ') from ' + when(w.skimmerAhead) : '') + '.';
                    txt += ' Mean depth ' + r2(w.depth) + ' in.';
                    // what the level readings fitted: the evaporation scale (dry stretches) and the rain reaching the pool (wet stretches)
                    var u = w.inUse;
                    if (u) {
                        var r2x = function (x) { return typeof x === 'number' ? (Math.round(x * 100) / 100).toFixed(2) : '--'; };
                        txt += ' Evaporation x' + r2x(u.evapScale) + (typeof u.fittedEvapScale === 'number' ? ' (fitted from ' + u.dryStretches + ' dry stretch' + (u.dryStretches === 1 ? '' : 'es') + (u.fitFromLevels ? '' : ', not used') + ')' : ' (entered; needs level readings over a few dry days)')
                            + ', rain reaching the pool x' + r2x(u.rainFactor) + (typeof u.fittedRainFactor === 'number' ? ' (fitted from ' + u.wetStretches + ' wet stretch' + (u.wetStretches === 1 ? '' : 'es') + (u.fitFromLevels ? '' : ', not used') + ')' : ' (entered; needs level readings before and after rain)') + '.';
                    }
                    var warn = !!(w.spillAhead || w.overSkimmer || w.skimmerAhead);
                    self._elWaterLevel.text(txt).css({ color: warn ? '#b35900' : '#666', fontWeight: warn ? 'bold' : '' });
                }
                var list = self._elWaterList.empty();
                var log = (w.log || []).slice().reverse();
                if (!log.length) { $('<div></div>').appendTo(list).css({ color: '#888' }).text('No water changes logged.'); return; }
                log.forEach(function (e) {
                    var row = $('<div></div>').appendTo(list).css({ display: 'flex', gap: '.6rem', alignItems: 'center', padding: '.1rem 0' });
                    $('<span></span>').appendTo(row).css({ minWidth: '9rem' }).text(new Date(e.t).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }));
                    $('<span></span>').appendTo(row).css({ minWidth: '9rem' }).text(e.kind === 'level' ? 'Level ' + (e.level >= 0 ? '+' : '') + e.level + ' in' : (e.kind === 'add' ? 'Added ' : 'Removed ') + e.inches + ' in');
                    $('<span></span>').appendTo(row).css({ color: '#666', flex: '1' }).text(e.note || '');
                    $('<i class="fas fa-trash" style="cursor:pointer"></i>').appendTo(row).attr('title', 'Delete this entry').on('click', function () {
                        $.deleteApiService('/state/autoSwg/bench/water/' + encodeURIComponent(e.id), {}, 'Deleting...', function () { self._loadWater(); });
                    });
                });
            } });
        },
        // The ticked kinds, plus chosen kinds the archive has no data for yet (kept as they were); undefined when nothing was changed.
        _interestKinds: function () {
            var self = this;
            if (!self._interestChanged || !self._elInterest) return undefined;
            var shown = {}, out = [];
            self._elInterest.find('div.picCheckbox[data-kind]').each(function () {
                var kind = $(this).attr('data-kind');
                shown[kind] = true;
                if (this.val()) out.push(kind);
            });
            (self._selectedKinds || []).forEach(function (k) { if (!shown[k] && out.indexOf(k) === -1) out.push(k); });
            return out;
        },
        // One checkbox per kind of data in the archive, by group, ticked when it is shown as history.
        _loadInterest: function (selected) {
            var self = this, box = self._elInterest;
            if (!box) return;
            self._selectedKinds = Array.isArray(selected) ? selected.slice() : [];
            self._interestChanged = false;
            $.getApiService('/state/poolMath/history/kinds', null, function (kinds, status, xhr) {
                box.empty();
                if (!Array.isArray(kinds) || !kinds.length) { box.hide(); return; }
                $('<div></div>').appendTo(box).css({ fontWeight: 'bold' }).text('Of Interest')
                    .attr('title', 'The PoolMath data shown as history. Everything PoolMath sends is kept, ticked or not.');
                var groups = [['test', 'Tests'], ['addition', 'Additions'], ['weather', 'Weather'], ['log', 'Other']];
                groups.forEach(function (g) {
                    var inGroup = kinds.filter(function (k) { return k.group === g[0]; });
                    if (!inGroup.length) return;
                    var row = $('<div></div>').appendTo(box).css({ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 .75rem', marginTop: '.2rem' });
                    $('<span></span>').appendTo(row).css({ width: '5rem', color: '#666' }).text(g[1]);
                    inGroup.forEach(function (k) {
                        var cb = $('<div></div>').appendTo(row).checkbox({ labelText: k.name + (k.unit ? ' (' + k.unit + ')' : ''), value: k.selected === true })
                            .attr('data-kind', k.kind)
                            .attr('title', k.count + ' entr' + (k.count === 1 ? 'y' : 'ies') + (k.first ? ', ' + new Date(k.first).toLocaleDateString([], { dateStyle: 'medium' }) + ' to ' + new Date(k.last).toLocaleDateString([], { dateStyle: 'medium' }) : ''));
                        cb.on('changed', function () { self._interestChanged = true; });
                    });
                });
                box.show();
            });
        },
        dataBind: function (obj) {
            var self = this, el = self.element;
            self._cfg = obj;
            dataBinder.bind(el.find('div.picAccordian-contents:first'), { shareCode: obj.shareCode || '', poolName: obj.poolName || '' });
            self._setShareLink(obj.shareCode || '');
            self._loadStatus(obj);
        },
        // The share page's address for a code (or a full share link), and the link's state: usable only while there is a code.
        _setShareLink: function (code) {
            var self = this, a = self._elShareLink;
            if (!a) return;
            code = typeof code === 'string' ? code.trim() : '';
            var url = '';
            if (/^https?:\/\//i.test(code)) url = code.split('?')[0].replace(/\.json$/i, '');
            else if (code) url = 'https://api.poolmathapp.com/share/' + encodeURIComponent(code);
            if (url) a.attr('href', url).css({ pointerEvents: '', opacity: '' }).removeAttr('aria-disabled');
            else a.removeAttr('href').css({ pointerEvents: 'none', opacity: '.4' }).attr('aria-disabled', 'true');
        },
        // What has been read from PoolMath so far: the archive's size and age, and the pool details taken from it.
        _loadStatus: function (cfg) {
            var self = this;
            if (!self._elStatus) return;
            var hasCode = !!(cfg && cfg.shareCode);
            var cols = self.element.find('div.picAccordian:first')[0].columns();
            cols[1].elText().text(hasCode ? 'On' : 'Off');
            if (!hasCode) {
                self._elStatus.hide();
                if (self._elVolume) self._elVolume.empty().hide();
                if (self._elInterest) self._elInterest.empty().hide();
                return;
            }
            $.getApiService('/state/poolMath', null, function (st, status, xhr) {
                if (!st || typeof st !== 'object') return;
                var parts = [];
                var fmt = function (iso) { return new Date(iso).toLocaleDateString([], { dateStyle: 'medium' }); };
                var fmtTime = function (iso) { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); };
                if (st.syncedAt) parts.push(st.count + ' log entries archived' + (st.oldest ? ', back to ' + fmt(st.oldest) : '') + '; '
                    + (st.checkedAt ? 'last read ' + fmtTime(st.checkedAt) : 'read ' + fmt(st.toppedUpAt || st.syncedAt)) + '.');
                else parts.push('Not read yet; the first read starts a few minutes after saving or starting njsPC.');
                if (st.pool && st.pool.gallons > 0) parts.push('Volume ' + st.pool.gallons.toLocaleString() + ' gal' + (st.pool.swgLbsPerDay > 0 ? ', SWG rating ' + st.pool.swgLbsPerDay + ' lb/day' : '') + '.');
                if (st.error) parts.push('Last error: ' + st.error);
                if (self._refreshMessage) { parts.push(self._refreshMessage); self._refreshMessage = ''; }
                self._elStatus.text(parts.join(' ')).show();
                if (st.syncedAt) self._loadInterest(st.historyKinds);
                self._comparePool({ name: (st.pool && st.pool.name) || cfg.poolName || '', gallons: st.pool && st.pool.gallons > 0 ? st.pool.gallons : 0 });
            });
        },
        // Compares PoolMath's pool name and volume with the pool body (the only body, else the pool). Nothing is written unless the user
        // copies them, and the copy is offered only on Nixie: on IntelliCenter and *Touch the body settings belong to the controller.
        _comparePool: function (pm) {
            var self = this, el = self._elVolume;
            if (!el) return;
            el.empty().hide();
            var pmName = (pm && typeof pm.name === 'string') ? pm.name.trim() : '';
            var gallons = pm && pm.gallons > 0 ? pm.gallons : 0;
            if (!pmName && !gallons) return;
            $.getApiService('/config/options/bodies', null, function (opts, status, xhr) {
                var bodies = (opts && Array.isArray(opts.bodies) ? opts.bodies : []).filter(function (b) { return b && b.isActive !== false; });
                if (!bodies.length) return;
                var body = bodies.length === 1 ? bodies[0] : (bodies.find(function (b) { return Number(b.type) === 0; }) || bodies.find(function (b) { return b.id === 1; }) || bodies[0]);
                var bodyName = body.name || ('Body ' + body.id);
                var fmt = function (v) { return Number(v).toLocaleString() + ' gal'; };
                var units = typeof body.capacityUnits === 'object' && body.capacityUnits !== null ? body.capacityUnits.val : body.capacityUnits;
                var inGallons = typeof units === 'undefined' || units === null || Number(units) === 1;
                var cap = Number(body.capacity) || 0;
                // the Bodies page limits names to 15 characters on IntelliCenter and 16 elsewhere
                var isIntelliCenter = (($('body').attr('data-controllertype') || '').toLowerCase() === 'intellicenter');
                var newName = pmName.substring(0, isIntelliCenter ? 15 : 16);
                var nameDiffers = !!newName && newName !== bodyName;
                var volDiffers = gallons > 0 && inGallons && cap !== gallons;
                var describe = function (n, v) { return [n ? n : '', v > 0 ? fmt(v) : ''].filter(function (x) { return x; }).join(', '); };
                if (!nameDiffers && !volDiffers) {
                    $('<span></span>').appendTo(el).css({ color: '#666' }).text('Matches the body: ' + describe(bodyName, gallons > 0 && inGallons ? cap : 0) + '.'
                        + (gallons > 0 && !inGallons ? ' Its capacity is not in gallons, so the volume was not compared.' : ''));
                    el.show();
                    return;
                }
                $('<span></span>').appendTo(el).css({ color: '#b35900', fontWeight: 'bold' }).html('<i class="fas fa-exclamation-triangle"></i> ')
                    .append($('<span></span>').text('PoolMath: ' + describe(pmName, gallons) + '; the body: ' + describe(bodyName, inGallons ? (cap > 0 ? cap : 0) : 0)
                        + (inGallons && !(cap > 0) && gallons > 0 ? ', no capacity' : '') + '.'
                        + (gallons > 0 && !inGallons ? ' The body capacity is not in gallons, so the volume was not compared.' : '')));
                var isNixie = (($('body').attr('data-controllertype') || '').toLowerCase() === 'nixie');
                if (!isNixie) {
                    $('<span></span>').appendTo(el).css({ color: '#666', marginLeft: '.5rem' }).text('Change it under Bodies if PoolMath is right; on this controller the body settings belong to the controller.');
                    el.show();
                    return;
                }
                var change = {}, lines = [];
                change.id = body.id;
                if (nameDiffers) { change.name = newName; lines.push('Name: ' + bodyName + ' \u2192 ' + newName + (newName.length < pmName.length ? ' (shortened to ' + newName.length + ' characters)' : '')); }
                if (volDiffers) { change.capacity = gallons; lines.push('Capacity: ' + (cap > 0 ? fmt(cap) : 'not set') + ' \u2192 ' + fmt(gallons)); }
                var btn = $('<div></div>').appendTo(el).actionButton({ text: 'Copy to Body', icon: '<i class="fas fa-copy"></i>' }).css({ marginLeft: '.5rem' });
                btn.on('click', function (e) {
                    var msg = $('<div></div>');
                    $('<div></div>').appendTo(msg).text('Change the body to match PoolMath? This is the same as saving it under Bodies.');
                    var ul = $('<ul></ul>').appendTo(msg).css({ margin: '.5rem 0 0 1rem', padding: 0 });
                    for (var i = 0; i < lines.length; i++) $('<li></li>').appendTo(ul).text(lines[i]);
                    $.pic.modalDialog.createConfirm('dlgConfirmCopyPoolMathBody', {
                        message: msg.html(),
                        width: '400px', height: 'auto', title: 'Copy from PoolMath',
                        buttons: [
                            { text: 'Copy', icon: '<i class="fas fa-copy"></i>', click: function () {
                                $.pic.modalDialog.closeDialog(this);
                                $.putApiService('/config/body', change, 'Saving Body...', function (b, status, xhr) { self._comparePool(pm); });
                            } },
                            { text: 'Cancel', icon: '<i class="far fa-window-close"></i>', click: function () { $.pic.modalDialog.closeDialog(this); } }
                        ]
                    });
                });
                el.show();
            });
        }
    });
    // Writing SWG entries to the owner's PoolMath log when the SWG % changes (njsPC controller/PoolMathSwgLog.ts). The sign-in comes from an
    // encrypted file on the controller, never from here: this panel only shows whether the file was found, the last sign-in and the last error.
    $.widget('pic.pnlPoolMathSwgLog', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            self._load();
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.empty();
            el.addClass('picConfigCategory cfgPoolMathSwgLog');
            var acc = $('<div></div>').appendTo(el).accordian({
                columns: [{ binding: 'title', glyph: 'fas fa-pen', style: { width: '14rem' } }, { binding: 'status', glyph: '', style: {} }]
            });
            var cols = acc[0].columns();
            cols[0].elText().text('PoolMath SWG Log');
            var pnl = acc.find('div.picAccordian-contents');
            var line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Write SWG % changes to my PoolMath log', binding: 'swgLogEnabled' })
                .attr('title', 'Adds an SWG entry to your PoolMath log each time the chlorinator\'s pool % changes (after it has held for 2 minutes), and two entries when a super chlorinate ends. Never at a start of njsPC.');
            line = $('<div></div>').appendTo(pnl);
            self._schedPick = $('<div></div>').appendTo(line).pickList({
                required: true, bindColumn: 0, displayColumn: 1, labelText: 'SWG Schedule', binding: 'swgLogScheduleId',
                columns: [{ binding: 'val', hidden: true, text: 'Id' }, { binding: 'desc', text: 'SWG Schedule' }],
                items: [{ val: -1, desc: 'Manual (use Run Hours below)' }], inputAttrs: { style: { width: '14rem' } }, labelAttrs: { style: { width: '7.5rem' } }
            }).attr('title', 'The schedule the SWG runs on. Each entry run time is the schedule window for the day (sunrise and sunset as of that day), to 0.1 h. Pick Manual to use Run Hours instead.');
            line = $('<div></div>').appendTo(pnl);
            self._hoursSpin = $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Run Hours', binding: 'swgLogHours', min: 0, max: 24, step: .1, fmtMask: '#,##0.#', dataType: 'number', units: 'hours a day', inputAttrs: { maxlength: 4, style: { width: '3.5rem' } }, labelAttrs: { style: { width: '7.5rem', marginRight: '.25rem' } } })
                .attr('title', 'The hours a day the cell runs, sent with each entry (to 0.1 h) when no SWG Schedule is chosen, or when the chosen one is missing or disabled. Nothing is written while this is 0 and no schedule gives a window.');
            el.on('selchanged', 'div.picPickList[data-bind=swgLogScheduleId]', function (evt) {
                self._showHoursUse(evt.newItem && evt.newItem.val);
            });
            self._elStatus = $('<div></div>').appendTo(pnl).css({ fontSize: '.85em', color: '#666', margin: '.3rem 0 .3rem 7.8rem' });
            var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(pnl);
            var btnSave = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Save SWG Log', icon: '<i class="fas fa-save"></i>' });
            btnSave.on('click', function (e) {
                var v = dataBinder.fromElement(pnl);
                var hours = Math.round((Number(v.swgLogHours) || 0) * 10) / 10;
                var schedId = parseInt(v.swgLogScheduleId, 10);
                if (isNaN(schedId)) schedId = -1;
                $.putApiService('/config/poolMath', { swgLogEnabled: v.swgLogEnabled === true, swgLogScheduleId: schedId, swgLogHours: hours }, 'Saving SWG Log...', function (c, status, xhr) {
                    self.dataBind(c);
                });
            });
        },
        // Run Hours is only the fallback while a schedule is chosen: its label says so and it is dimmed.
        _showHoursUse: function (schedId) {
            var self = this;
            if (!self._hoursSpin) return;
            var usingSchedule = Number(schedId) >= 0;
            self._hoursSpin.find('label.picSpinner-label:first').text(usingSchedule ? 'Run Hours if none' : 'Run Hours');
            self._hoursSpin.css({ opacity: usingSchedule ? .55 : '' });
        },
        // The schedules to choose from (as SWG Assist lists them), then the settings.
        _load: function () {
            var self = this;
            var loadCfg = function () {
                $.getApiService('/config/poolMath', null, function (cfg, status, xhr) {
                    if (cfg && typeof cfg === 'object') self.dataBind(cfg);
                });
            };
            $.getApiService('/config/options/schedules', null, function (sopts) {
                var circuits = (sopts && sopts.circuits) || [];
                var schedules = (sopts && sopts.schedules) || [];
                var timeTypes = (sopts && sopts.scheduleTimeTypes) || [];
                var fmt = function (typeVal, minutes) {
                    var tt = timeTypes.find(function (t) { return t.val === typeVal; });
                    if (tt && tt.name === 'sunrise') return 'Sunrise';
                    if (tt && tt.name === 'sunset') return 'Sunset';
                    return typeof minutes === 'number' && typeof minutes.formatTime === 'function' ? minutes.formatTime('h:mmtt', '--:--') : '--:--';
                };
                var items = [{ val: -1, desc: 'Manual (use Run Hours below)' }];
                schedules.forEach(function (s) {
                    if (s.disabled) return;
                    var circuit = circuits.find(function (c) { return c.id === s.circuit; }) || { name: 'Circuit ' + s.circuit };
                    items.push({ val: s.id, desc: circuit.name + ' ' + fmt(s.startTimeType, s.startTime) + '-' + fmt(s.endTimeType, s.endTime) + ' (#' + s.id + ')' });
                });
                self._schedPick[0].items(items);
                loadCfg();
            }, loadCfg);
        },
        dataBind: function (obj) {
            var self = this, el = self.element;
            obj = obj || {};
            dataBinder.bind(el.find('div.picAccordian-contents:first'), { swgLogEnabled: obj.swgLogEnabled === true, swgLogScheduleId: obj.swgLogScheduleId >= 0 ? obj.swgLogScheduleId : -1, swgLogHours: obj.swgLogHours > 0 ? obj.swgLogHours : 0 });
            self._cfgScheduleId = obj.swgLogScheduleId;
            self._showHoursUse(obj.swgLogScheduleId);
            var cols = el.find('div.picAccordian:first')[0].columns();
            cols[1].elText().text(obj.swgLogEnabled === true ? 'On' : 'Off');
            self._loadStatus();
        },
        // Whether the credentials file was found, the last sign-in, the last error and what is waiting; never the user, password or token.
        _loadStatus: function () {
            var self = this;
            if (!self._elStatus) return;
            $.getApiService('/state/poolMath/swgLog', null, function (st, status, xhr) {
                var box = self._elStatus.empty();
                if (!st || typeof st !== 'object') return;
                var fmtTime = function (iso) { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); };
                var row = function (text, warn) {
                    var d = $('<div></div>').appendTo(box);
                    if (warn) d.css({ color: '#b35900' }).html('<i class="fas fa-exclamation-triangle"></i> ').append($('<span></span>').text(text));
                    else d.text(text);
                };
                var found = st.credentialsFile === 'found';
                if (typeof st.credentialsFile === 'string') row(found ? 'Credentials file found on the controller.' : 'No credentials file on the controller; create it there with the one-line command in the poolmath-rig README.', !found && st.enabled);
                if (st.feeder) row('Changes come from ' + st.feeder + ': each entry carries its time, % and FC rate, with its run hours to 0.1 h (the schedule and Run Hours below are used only for super chlorinate when the % differs).');
                else if (st.hoursNote) row('Run time: ' + st.hoursNote, st.hoursSource !== 'schedule' && (Number(self._cfgScheduleId) >= 0));
                else if (st.enabled && st.hoursPerDay > 0) row('Run time: ' + st.hoursPerDay + ' h a day, set by hand.');
                if (st.lastSignIn) row('Last sign-in ' + (st.lastSignIn.ok ? 'OK' : 'FAILED') + (st.lastSignIn.at ? ', ' + fmtTime(st.lastSignIn.at) : '') + '.', !st.lastSignIn.ok);
                else if (st.enabled) row('Not signed in yet; njsPC signs in when it first writes an entry.');
                if (st.lastWritten) row('Last written: SWG ' + st.lastWritten.hours + ' h @ ' + st.lastWritten.percent + '%, ' + st.lastWritten.ppm + ' ppm, for ' + fmtTime(st.lastWritten.ts) + '.');
                if (st.pending > 0) row(st.pending + ' entr' + (st.pending === 1 ? 'y' : 'ies') + ' waiting to be written.');
                if (st.note && !(!found && /credentials file/i.test(st.note))) row(st.note, true);
                if (st.lastError) row('Last error' + (st.lastErrorAt ? ' (' + fmtTime(st.lastErrorAt) + ')' : '') + ': ' + st.lastError, true);
            });
        }
    });
    $.widget('pic.pnlChemSetpoints', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.addClass('pnl-chemcontroller-setpoints');
            var binding = o.binding || '';
            var line = $('<div></div>').appendTo(el);
            if (typeof o.siCalcTypes !== 'undefined') {
                // If this is not a REM Chem the siCalcTypes are not passed into this widget.  This will only create the option when it is a REM Chem.
                $('<div></div>').appendTo(line).pickList({
                    binding: 'siCalcType',
                    bindColumn: 0, displayColumn: 2,
                    labelText: 'Balance Calculation',
                    columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Calculation Type', style: { whiteSpace: 'nowrap' } }],
                    items: o.siCalcTypes,
                    inputAttrs: { style: { width: '12.5rem' } },
                    labelAttrs: { style: { marginLeft: '.25rem' } }
                });
            }


            var grpSetpoints = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(el);
            $('<legend></legend>').text('Setpoints').appendTo(grpSetpoints);
            line = $('<div></div>').appendTo(grpSetpoints);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true, labelText: 'pH Setpoint', binding: binding + 'ph.setpoint', fmtMask: "#,##0.0#", emptyMask: "-.-", min: 7.0, max: 7.6, step: .1, units: '',
                inputAttrs: { style: { width: '3.5rem' } },
                labelAttrs: { style: { width: '6.4rem', marginRight: '.25rem' } },
            });
            line = $('<div></div>').appendTo(grpSetpoints);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true, labelText: 'ORP Setpoint', binding: binding + 'orp.setpoint', fmtMask: "#,##0", emptyMask: "---", min: 400, max: 800, step: 10, units: 'mV',
                inputAttrs: { style: { width: '3.5rem' } },
                labelAttrs: { style: { width: '6.4rem', marginRight: '.25rem' } }
            });

            var grpIndex = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(el);
            $('<legend></legend>').text('Index Values').appendTo(grpIndex);
            line = $('<div></div>').appendTo(grpIndex);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Total Alkalinity', fmtMask: "#,##0", emptyMask: "---", binding: binding + 'alkalinity', min: 25, max: 800, step: 10, units: 'ppm', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { width: '8.3rem', marginRight: '.25rem' } } });
            line = $('<div></div>').appendTo(grpIndex);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Calcium Hardness', fmtMask: "#,##0", emptyMask: "---", binding: binding + 'calciumHardness', min: 25, max: 800, step: 1, units: 'ppm', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { width: '8.3rem', marginRight: '.25rem' } } });
            line = $('<div></div>').appendTo(grpIndex);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Cyanuric Acid', fmtMask: "#,##0", emptyMask: "---", binding: binding + 'cyanuricAcid', min: 0, max: 201, step: 1, units: 'ppm', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { width: '8.3rem', marginRight: '.25rem' } } });
            line = $('<div></div>').appendTo(grpIndex);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Borates', fmtMask: "#,##0", emptyMask: "---", binding: binding + 'borates', min: 0, max: 201, step: 1, units: 'ppm', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { width: '8.3rem', marginRight: '.25rem' } } });
        }
    });
    $.widget('pic.pnlChemPhSettings', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.addClass('pnl-chemcontroller-phsettings');
            var sec = $('<div></div>').appendTo(el).css({ display: 'inline-block', verticalAlign: 'top', paddingRight: '1rem' });
            $('<div></div>').appendTo(sec).checkbox({ labelText: 'pH Enabled', binding: 'ph.enabled' });
            $('<div></div>').appendTo(sec).checkbox({ labelText: 'pH Dose Priority', binding: 'ph.dosePriority' }).css({ marginLeft: '2rem' }).attr('title', 'Check this box to disable ORP dosing while pH is being dosed.  This includes disabling chlorinators on the body.');
            //sec = $('<div></div>').appendTo(el).css({ display: 'inline-block', verticalAlign: 'top' });
            var grpDose = $('<fieldset></fieldset>').css({ display: 'block', verticalAlign: 'top' }).appendTo(sec);
            $('<legend></legend>').text('Dosing Parameters').appendTo(grpDose);
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).pickList({
                binding: 'ph.phSupply',
                bindColumn: 0, displayColumn: 2,
                labelText: 'Dose',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Method', style: { whiteSpace: 'nowrap' } }],
                items: o.phSupplyTypes,
                inputAttrs: { style: { width: '5.1rem' } },
                labelAttrs: { style: { width: '3rem' } }
            })
                .on('selchanged', function (evt) {
                    if (evt.newItem.name === 'acid') el.find('.pnl-acidType').show();
                    else el.find('.pnl-acidType').hide();

                });
            $('<div></div>').appendTo(line).pickList({
                binding: 'ph.dosingMethod',
                bindColumn: 0, displayColumn: 2,
                labelText: 'By',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Method', style: { whiteSpace: 'nowrap' } }],
                items: o.dosingMethods,
                inputAttrs: { style: { width: '7rem' } },
                labelAttrs: { style: { marginLeft: '.25rem' } }
            })
                .on('selchanged', function (evt) {
                    switch (evt.newItem.name) {
                        case 'time':
                            el.find('div.pnl-phDose-time').show();
                            el.find('div.pnl-phDose-volume').hide();
                            el.find('div.pnl-phDose-delay').show();
                            el.find('.pnl-phDose-mix').show();
                            break;
                        case 'volume':
                            el.find('div.pnl-phDose-time').hide();
                            el.find('div.pnl-phDose-volume').show();
                            el.find('div.pnl-phDose-delay').show();
                            el.find('.pnl-phDose-mix').show();
                            break;
                        case 'volumeTime':
                            el.find('div.pnl-phDose-time').show();
                            el.find('div.pnl-phDose-volume').show();
                            el.find('div.pnl-phDose-delay').show();
                            el.find('.pnl-phDose-mix').show();
                            break;
                        default:
                            el.find('div.pnl-phDose-time').hide();
                            el.find('div.pnl-phDose-volume').hide();
                            el.find('div.pnl-phDose-delay').hide();
                            el.find('.pnl-phDose-mix').hide();
                            break;
                    }
                });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-acidType').hide();
            $('<div></div>').appendTo(line).pickList({
                binding: 'ph.acidType',
                bindColumn: 0, displayColumn: 2,
                labelText: 'Using',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Acid Type', style: { whiteSpace: 'nowrap' } }],
                items: o.acidTypes,
                units: 'muriatic acid',
                inputAttrs: { style: { width: '10rem' } },
                labelAttrs: { style: { width: '3rem' } }
            });

            line = $('<div></div>').appendTo(grpDose).addClass('pnl-phDose-delay').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.startDelay', labelText: 'Delay', min: 0, max: 59, step: .1, fmtMask: '#,##0.#', dataType: 'number', labelAttrs: { style: { width: '3rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'min after pump start' });
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-phDose-volume').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.maxDosingVolume', labelText: 'Max Vol', min: 0, max: 9999, dataType: 'number', labelAttrs: { style: { width: '4.5rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL per Dose' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-phDose-time').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.maxDosingTimeHours', labelText: 'Max Time', min: 0, max: 23, dataType: 'number', labelAttrs: { style: { width: '4.5rem' } }, inputAttrs: { style: { width: '2.1rem' } }, units: 'hrs' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.maxDosingTimeMinutes', labelText: 'Minutes', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'min' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.maxDosingTimeSeconds', labelText: 'Seconds', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'sec per Dose' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-phDose-delay').hide();
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.maxDailyVolume', labelText: 'Max limit per rolling 24 hours', min: 0, max: 9999, dataType: 'number', labelAttrs: { style: { marginRight: '.15rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-phDose');
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Disable on Freeze', binding: 'ph.disableOnFreeze' }).attr('title', 'Check this box to disable pH dosing while freeze protection is active.');


            var grpMix = $('<fieldset></fieldset>').addClass('pnl-phDose-mix').css({ display: 'block', verticalAlign: 'top' }).appendTo(sec).hide();
            $('<legend></legend>').text('Mixing').appendTo(grpMix);
            line = $('<div></div>').appendTo(grpMix);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.mixingTimeHours', labelText: 'Time', min: 0, max: 23, dataType: 'number', labelAttrs: { style: { width: '3.7rem' } }, inputAttrs: { style: { width: '2.1rem' } }, units: 'hrs' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'ph.mixingTimeMinutes', labelText: 'Minutes', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'min' });
            line = $('<div></div>').appendTo(grpMix);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Mix only when flow detected', binding: 'ph.flowOnlyMixing' }).css({ marginLeft: '2rem' }).attr('title', 'Check this box to only mix chemicals when flow is detected.');
            //$('<div></div>').appendTo(line).valueSpinner('')
        }
    });
    $.widget('pic.pnlChemORPSettings', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _showOptions: function () {
            var self = this, o = self.options, el = self.element;
            var data = dataBinder.fromElement(el);
            console.log(data);
            if (!data.orp.enabled) {
                el.find('div.pnl-dosing').hide();
                el.find('div.picCheckbox[data-bind="orp.useChlorinator"]').hide();
            }
            else {
                el.find('div.pnl-dosing').show();
                el.find('div.picCheckbox[data-bind="orp.useChlorinator"]').show();
                if (data.orp.useChlorinator) {
                    // We need to hide the following:
                    // DoseBy dropdown
                    // Volume options
                    // Max Limits
                    // Delay
                    // Mixing
                    el.find('div.picPickList[data-bind="orp.dosingMethod"]').each(function () {
                        this.val(1);
                        $(this).hide();
                    });
                    el.find('div.picValueSpinner[data-bind="orp.maxDailyVolume"]').hide();
                    el.find('div.picValueSpinner[data-bind="orp.startDelay"]').hide();
                    el.find('div.picValueSpinner[data-bind="orp.dosingMethod"]').hide();
                    
                    //el.find('.pnl-orpDose-mix').hide();
                    el.find('div.pnl-orpDose-mixtime').hide();
                    el.find('div.pnl-orpDose-time').hide();
                    el.find('.grp-dosingparams hr').hide()
                    el.find('div.picPickList[data-bind="orp.chlorDosingMethod"]').show();
                    el.find('div.picPickList[data-bind="orp.chlorId"]').show();
                    /*
                    2024.12.25 RSG - support for multiple chlors; but let's not overcomplicate things so leave the settings enabled but ignore them later
                    if (data.orp.chlorDosingMethod > 0) {
                        // need to adjust for more than one chlor... but since there is only a single
                        // "useChlorinator" field this would be a lot of changes across the board 
                        $('div.picValueSpinner[data-bind="poolSetpoint"]').addClass('disabled');
                        $('div.picValueSpinner[data-bind="spaSetpoint"]').addClass('disabled');
                        $('div.cfgChlorinator').find('div.picPickList[data-bind="body"]').addClass('disabled');
                    }
                    else {
                        $('div.picValueSpinner[data-bind="poolSetpoint"]').removeClass('disabled');
                        $('div.picValueSpinner[data-bind="spaSetpoint"]').removeClass('disabled');
                        $('div.cfgChlorinator').find('div.picPickList[data-bind="body"]').removeClass('disabled');
                    } */
                }
                else {
                    el.find('div.picPickList[data-bind="orp.dosingMethod"]').show();
                    el.find('div.picValueSpinner[data-bind="orp.maxDailyVolume"]').show();
                    el.find('div.picValueSpinner[data-bind="orp.startDelay"]').show();
                    el.find('.pnl-orpDose-mix').show();
                    el.find('div.pnl-orpDose-mixtime').show();
                    $('.grp-dosingparams hr').show()
                    el.find('div.picPickList[data-bind="orp.chlorDosingMethod"]').hide();
                    $('div.picValueSpinner[data-bind="poolSetpoint"]').removeClass('disabled');
                    $('div.picValueSpinner[data-bind="spaSetpoint"]').removeClass('disabled');
                    $('div.cfgChlorinator').find('div.picPickList[data-bind="body"]').removeClass('disabled');
                    el.find('div.picPickList[data-bind="orp.chlorId"]').hide();
                    el.find('div.pnl-orpDose-time').show();
                }
            }
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.addClass('pnl-chemcontroller-orpsettings');
            var line = $('<div></div>').appendTo(el);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'ORP Enabled', binding: 'orp.enabled' }).on('changed', function (evt) { self._showOptions(); });
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Use Chlorinator', binding: 'orp.useChlorinator' }).css({ marginLeft: '2rem' })
                .on('changed', function (evt) {

                    self._showOptions();

                    //if (evt.newVal) {
                    //    el.find('div.pnl-dosing').hide();
                    //}
                    //else {
                    //    el.find('div.pnl-dosing').show();
                    //}
                });
            sec = $('<div></div>').appendTo(el).css({ display: 'inline-block', verticalAlign: 'top', paddingRight: '1rem' }).addClass('pnl-dosing');
            line = $('<div></div>').appendTo(sec);

            var grpDose = $('<fieldset></fieldset>').css({ display: 'block', verticalAlign: 'top' }).addClass('grp-dosingparams').appendTo(line);
            $('<legend></legend>').text('Dosing Parameters').appendTo(grpDose);
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).pickList({
                binding: 'orp.dosingMethod',
                bindColumn: 0, displayColumn: 2,
                labelText: 'Dose By',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Method', style: { whiteSpace: 'nowrap' } }],
                items: o.dosingMethods,
                inputAttrs: { style: { width: '7rem' } },
                labelAttrs: { style: { width: '4rem' } }
            })
                .on('selchanged', function (evt) {
                    switch (evt.newItem.name) {
                        case 'time':
                            el.find('div.pnl-orpDose-time').show();
                            el.find('div.pnl-orpDose-volume').hide();
                            el.find('div.pnl-orpDose-delay').show();
                            el.find('.pnl-orpDose-mix').show();
                            break;
                        case 'volume':
                            el.find('div.pnl-orpDose-time').hide();
                            el.find('div.pnl-orpDose-volume').show();
                            el.find('div.pnl-orpDose-delay').show();
                            el.find('.pnl-orpDose-mix').show();
                            break;
                        case 'volumeTime':
                            el.find('div.pnl-orpDose-time').show();
                            el.find('div.pnl-orpDose-volume').show();
                            el.find('div.pnl-orpDose-delay').show();
                            el.find('.pnl-orpDose-mix').show();
                            break;
                        default:
                            el.find('div.pnl-orpDose-time').hide();
                            el.find('div.pnl-orpDose-volume').hide();
                            el.find('div.pnl-orpDose-delay').hide();
                            el.find('.pnl-orpDose-mix').hide();
                            break;
                    }
                }).css({ marginRight: '1rem' });
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).pickList({
                binding: 'orp.chlorId',
                bindColumn: 0, displayColumn: 1,
                labelText: 'Chlorinator',
                columns: [{ binding: 'id', text: 'id', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: o.chlorinators.filter(chlor => chlor.isActive),
                inputAttrs: { style: { width: '16rem' } },
                labelAttrs: { style: { width: '6rem' } }
            })
                .on('selchanged', function (evt) {
                    console.log(`changed chlorinator to ${evt.newItem.name}`);
                    self._showOptions();
                }).css({ marginRight: '1rem' });
            $('<div></div>').appendTo(line).pickList({
                binding: 'orp.chlorDosingMethod',
                bindColumn: 0, displayColumn: 2,
                labelText: 'Dose By',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Method', style: { whiteSpace: 'nowrap' } }],
                items: o.chlorDosingMethods,
                inputAttrs: { style: { width: '18rem' } },
                labelAttrs: { style: { width: '4rem' } }
            })
                .on('selchanged', function (evt) {
                    console.log(`changed chlor dosing to ${evt.newItem.name}`);
                    self._showOptions();
                }).css({ marginRight: '1rem' });
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.phLockout', labelText: 'pH Lockout', min: 7.2, max: 8.4, step: .1, dataType: 'number', fmtMask: '#,##0.0#', labelAttrs: { style: { width: '5.5rem' } }, inputAttrs: { style: { width: '3.5rem' } } })
                .addClass('pnl-orpDose-delay')
                .attr('title', 'Set the minimum pH threshold where orp will not dose.\nIf the ph is higher than the lockout threshold orp dispensing will be suspended.');
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-orpDose-delay').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.startDelay', labelText: 'Delay', min: 0, max: 59, step: .1, fmtMask: '#,##0.#', dataType: 'number', labelAttrs: { style: { width: '4rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'min after pump start' })
                .attr('title', 'The number of minutes to delay after flow is detected before attempting to dose\nSet this value to ample amount of time for probe readings to be acquired and flow to stabilize.');
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-orpDose-volume').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.maxDosingVolume', labelText: 'Max Vol', min: 0, max: 9999, dataType: 'number', labelAttrs: { style: { width: '4.5rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-orpDose-time').hide();
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.maxDosingTimeHours', labelText: 'Max Time', min: 0, max: 23, dataType: 'number', labelAttrs: { style: { width: '4.5rem' } }, inputAttrs: { style: { width: '2.1rem' } }, units: 'hrs' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.maxDosingTimeMinutes', labelText: 'Minutes', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'min' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.maxDosingTimeSeconds', labelText: 'Seconds', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'sec per Dose' });

            line = $('<div></div>').appendTo(grpDose).addClass('pnl-orpDose-delay').hide();
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.maxDailyVolume', labelText: 'Max limit per rolling 24 hours', min: 0, max: 9999, dataType: 'number', labelAttrs: { style: { marginRight: '.15rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-orpDose');
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Disable on Freeze', binding: 'orp.disableOnFreeze' }).attr('title', 'Check this box to disable ORP dosing while freeze protection is active.');


            var grpMix = $('<fieldset></fieldset>').addClass('pnl-orpDose-mix').css({ display: 'block', verticalAlign: 'top' }).appendTo(sec).hide();
            $('<legend></legend>').text('Mixing').appendTo(grpMix);
            line = $('<div></div>').addClass('pnl-orpDose-mixtime').appendTo(grpMix);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.mixingTimeHours', labelText: 'Time', min: 0, max: 23, dataType: 'number', labelAttrs: { style: { width: '3.7rem' } }, inputAttrs: { style: { width: '2.1rem' } }, units: 'hrs' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'orp.mixingTimeMinutes', labelText: 'Minutes', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'min' });
            line = $('<div></div>').appendTo(grpMix);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Mix only when flow detected', binding: 'orp.flowOnlyMixing' }).css({ marginLeft: '2rem' }).attr('title', 'Check this box to only mix chemicals when flow is detected.');
            self._showOptions();
        }
    });
    $.widget('pic.pnlChemAlarmSettings', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildPhPanel: function () {
            var self = this, o = self.options, el = self.element;
            var grpAlarm = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            $('<legend></legend>').text(`pH Alarms`).appendTo(grpAlarm);
            line = $('<div></div>').appendTo(grpAlarm);
            $('<div></div>').appendTo(line).checkbox({ canEdit: true, labelText: 'pH Range', binding: 'ph.tolerance.enabled' }).css({ width: '8.7rem' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Low', min: 6.8, max: 7.4, step: .1, fmtMask: "#,##0.0", binding: 'ph.tolerance.low' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'High', min: 7.4, max: 8.3, step: .1, fmtMask: "#,##0.0", binding: 'ph.tolerance.high' });
            return grpAlarm;
        },
        _buildORPPanel: function () {
            var self = this, o = self.options, el = self.element;
            var grpAlarm = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            $('<legend></legend>').text(`ORP Alarms`).appendTo(grpAlarm);
            return grpAlarm;
        },
        _buildRangePanel: function () {
            var self = this, o = self.options, el = self.element;
            var outer = $('<div></div>');
            var grpAlarm = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(outer);
            $('<legend></legend>').text(`Ideal Range Settings`).appendTo(grpAlarm);
            var line = $('<div></div>').appendTo(grpAlarm).css({ marginTop: '-7px', width: '17rem', fontSize: '.7rem' }).html(`Set the high and low ranges below.  Check the box if you would like these alerts to appear in the chemistry section of the dashboard.`);


            line = $('<div></div>').appendTo(grpAlarm);
            $('<span></span>').appendTo(line).css({ width: '5.7rem', display: 'inline-block' });
            $('<label></label>').appendTo(line).css({ width: '5.5rem', display: 'inline-block', textAlign: 'center', marginRight: '.15rem' }).text('Low');
            $('<label></label>').appendTo(line).css({ width: '5.5rem', display: 'inline-block', textAlign: 'center', marginRight: '.15rem' }).text('High');


            line = $('<div></div>').appendTo(grpAlarm);
            $('<hr></hr>').appendTo(line).css({ margin: '2px' });
            line = $('<div></div>').appendTo(grpAlarm);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Balance', binding: 'lsiRange.enabled' }).css({ width: '5.7rem' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: -.9, max: 0, step: .1, binding: 'lsiRange.low' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: 0, max: .9, step: .1, binding: 'lsiRange.high' });
            line = $('<div></div>').appendTo(grpAlarm);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'pH', binding: 'ph.tolerance.enabled' }).css({ width: '5.7rem' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: 6.8, max: 7.4, step: .1, fmtMask: "#,##0.0", binding: 'ph.tolerance.low' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: 7.4, max: 8.1, step: .1, fmtMask: "#,##0.0", binding: 'ph.tolerance.high' });

            line = $('<div></div>').appendTo(grpAlarm);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'ORP', binding: 'orp.tolerance.enabled' }).css({ width: '5.7rem' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: 400, max: 700, step: 1, fmtMask: "#,##0", binding: 'orp.tolerance.low' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, min: 700, max: 950, step: 1, fmtMask: "#,##0", binding: 'orp.tolerance.high' });

            var tankAlarm = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(outer);;
            $('<legend></legend>').text(`Tank Alarm Settings`).appendTo(tankAlarm);
            var tankLine = $('<div></div>').appendTo(tankAlarm).css({ marginTop: '-7px', width: '16rem', fontSize: '.7rem' }).html(`Set the % for which your tank will trigger the empty alarm.`);


            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<span></span>').appendTo(tankLine).css({ width: '5.7rem', display: 'inline-block' });
            $('<label></label>').appendTo(tankLine).css({ width: '5.5rem', display: 'inline-block', textAlign: 'center', marginRight: '.15rem' }).text('Percentage');


            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<hr></hr>').appendTo(tankLine).css({ margin: '2px' });
            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<div></div>').appendTo(tankLine).checkbox({ labelText: 'pH Tank', binding: 'ph.tank.alarmEmptyEnabled' }).css({ width: '6.5rem' });
            $('<div></div>').appendTo(tankLine).valueSpinner({ canEdit: true, min: 0, max: 100, step: 1, units: '%', binding: 'ph.tank.alarmEmptyLevel' });
            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<div></div>').appendTo(tankLine).checkbox({ labelText: 'ORP Tank', binding: 'orp.tank.alarmEmptyEnabled' }).css({ width: '6.5rem' });
            $('<div></div>').appendTo(tankLine).valueSpinner({ canEdit: true, min: 0, max: 100, step: 1, units: '%', binding: 'orp.tank.alarmEmptyLevel' });
            return outer;
        },
        _buildControls: async function () {
            var self = this, o = self.options, el = self.element;
            var pnlControllers = el.parents('div.picConfigCategory.cfgChemControllers:first');
            el.addClass('pnl-chemcontroller-alarms');
            var sec = $('<div></div>').appendTo(el).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildRangePanel().appendTo(sec).css({ display: 'block' });
            //self._buildPhPanel(o.remServers, 'pH').appendTo(sec).css({ display: 'block' });
            //self._buildORPPanel(o.remServers, 'ORP').appendTo(sec).css({ display: 'block' });
        }
    });
    $.widget('pic.pnlChemHardware', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildFlowSensorPanel: function (remServers) {
            var self = this, o = self.options, el = self.element;
            var grpSensor = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            let binding = 'flowSensor.';
            $('<legend></legend>').text(`Flow Sensor`).appendTo(grpSensor);
            var sec = $('<div></div>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(grpSensor);
            var line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}type`, value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Pump Type', style: { whiteSpace: 'nowrap' } }],
                items: o.flowSensorTypes,
                inputAttrs: { style: { width: '8.5rem' } }
            }).on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                evt.newItem.remAddress ? grp.find('.pnl-rem-address').show() : grp.find('.pnl-rem-address').hide();
                if (evt.newItem.val === 4) grp.find('div[data-bind$=minimumPressure]').show();
                else grp.find('div[data-bind$=minimumPressure]').hide();
                if (evt.newItem.val === 2) grp.find('div[data-bind$=minimumFlow]').show();
                else grp.find('div[data-bind$=minimumFlow]').hide();
            });
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}connectionId`,
                bindColumn: 0, displayColumn: 1,
                labelText: 'Connection',
                columns: [{ binding: 'uuid', text: 'uuid', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: remServers,
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).addClass('pnl-rem-address').hide().on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                grp.find('div[data-bind$=".deviceBinding"]').each(function () {
                    this.items(evt.newItem.devices);
                });
            });
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}deviceBinding`,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Device',
                columns: [{ binding: 'binding', text: 'binding', hidden: true }, { binding: 'category', text: 'Category', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Device', style: { whiteSpace: 'nowrap' } }],
                items: [],
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).hide().addClass('pnl-rem-address');
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.minimumFlow`, labelText: 'Min Flow', dataType: 'number', fmtType: '#,##0.0#', min: 1, max: 140, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '6.2rem' } }, units: 'gpm'
            }).hide();
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.minimumPressure`, labelText: 'Min Pressure', dataType: 'number', fmtType: '#,##0.0#', min: 1, max: 30, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '7rem' } }, units: 'psi'
            }).hide();

            sec = $('<div></div>').addClass('warning-message').css({ display: 'inline-block', verticalAlign: 'top', width: '16.5rem', fontSize: '8.5pt', marginLeft: '1rem' }).appendTo(grpSensor);
            $('<div></div>').appendTo(sec).html('<div><span style="font-weight:bold">WARNING:</span><span> It is highly advisable that you install and specify a flow detection sensor.  This will ensure there is proper flow prior to turning on any of the dosing pumps.  Chemical dispensed while the pump is not running could result in equipment damage or risk to bathers.<span></div>');
            return grpSensor;

        },
        _buildProbePanel: function (remServers, type) {
            var self = this, o = self.options, el = self.element;
            var grpProbe = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            let binding = type.toLowerCase() + '.probe.';
            $('<legend></legend>').text(`${type} Probe`).appendTo(grpProbe);
            var line = $('<div></div>').appendTo(grpProbe);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}type`, value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Probe Type', style: { whiteSpace: 'nowrap' } }],
                items: type === 'pH' ? o.phProbeTypes : o.orpProbeTypes,
                inputAttrs: { style: { width: '8.5rem' } }
            }).on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                evt.newItem.remAddress ? grp.find('.pnl-rem-address').show() : grp.find('.pnl-rem-address').hide();
            });
            line = $('<div></div>').appendTo(grpProbe);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}connectionId`,
                bindColumn: 0, displayColumn: 1,
                labelText: 'Connection',
                columns: [{ binding: 'uuid', text: 'uuid', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: remServers,
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).addClass('pnl-rem-address').hide().on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                grp.find('div[data-bind$=".deviceBinding"]').each(function () {
                    this.items(evt.newItem.devices);
                });
            });
            line = $('<div></div>').appendTo(grpProbe);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}deviceBinding`,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Device',
                columns: [{ binding: 'binding', text: 'binding', hidden: true }, { binding: 'category', text: 'Category', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Device', style: { whiteSpace: 'nowrap' } }],
                items: [],
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).hide().addClass('pnl-rem-address');
            line = $('<div></div>').appendTo(grpProbe);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Flow Readings Only', binding: `${type.toLowerCase()}.flowReadingsOnly` }).attr('title', 'Check if you want to ignore readings from the probe when no flow is detected.').addClass('pnl-rem-address').hide();
            if (type === 'pH') {
                line = $('<div></div>').appendTo(grpProbe);
                $('<div></div>').appendTo(line).checkbox({ labelText: 'Feed Body Temperature', binding: `${binding}feedBodyTemp` }).attr('title', 'Check if you want to feed the temperature from the currently running body for temp compensation.').hide().addClass('pnl-rem-address');
            }
            line = $('<div></div>').appendTo(grpProbe)
            $('<div></div>').appendTo(line).checkbox({ labelText: 'REM Feed', binding: `${binding}remFeedEnabled` }).attr('title', 'This box will be checked if the feed for this probe is enabled in REM.  If this box is not checked, and you check it, the feed will be created for you.  Unchecking the feed will set it as disabled on REM.').addClass('pnl-rem-address').hide();
            return grpProbe;
        },
        _showPumpCalibrateDialog: function (chemType) {
            var self = this, o = self.options, el = self.element;
            var dlg = $.pic.modalDialog.createDialog('dlgCalibrateChemPump', {
                message: 'Calibrate Chemistry Pump',
                width: '400px',
                height: 'auto',
                title: 'Calibrate Chemistry Pump',
                position: { my: "center top", at: "center top", of: document },

                buttons: [{
                    id: 'btnCalibrate',
                    text: 'Start Calibration', icon: '<i class="fas fa-fill-drip"></i>',
                    click: function () {
                        var cal = dataBinder.fromElement(dlg);
                        var chem = dataBinder.fromElement(el.parents('div.cfgChemController:first'));
                        cal.id = chem.id;
                        cal.chemType = chemType.toLowerCase();
                        var btnCal = dlg.find('#btnCalibrate');
                        var btnCancel = dlg.find(`#btnCancel`);
                        if (makeBool(dlg.attr('data-calibrating')) === true) {
                            $.putApiService('/state/chemController/cancelDosing', cal, function (c, status, xhr) {
                                dlg.attr('data-calibrating', false);
                                dlg.find('div.calibrationTime').show();
                                btnCancel.show();
                                btnCal[0].buttonText('Start Calibration');
                                dlg.find('div.calibrationStatus').hide();
                            });
                        }
                        else {
                            $.putApiService('/config/chemController/calibrateDose', cal, `Running ${chemType} pump for ${cal.time} seconds`, function (data, status, xhr) {
                                dlg.attr('data-calibrating', true);
                                dlg.find('div.calibrationTime').hide();
                                btnCancel.hide();
                                btnCal[0].buttonText('End Calibration');
                                dlg.find('div.calibrationStatus').show();
                                dlg.find('div.calibrationStatus > span').text(dataBinder.formatDuration(cal.time, '#,##0'));
                            });
                        }
                    }
                },
                    {
                    id: 'btnCancel',
                    text: 'Cancel', icon: '<i class="far fa-window-close"></i>',
                    click: function () { $.pic.modalDialog.closeDialog(this); }
                }]
            });
            var line = $('<div></div>').addClass('warning-message').css({ display: 'inline-block', verticalAlign: 'top', width: '22rem', fontSize: '8.5pt', marginLeft: '1rem' }).appendTo(dlg);
            $('<div></div>').appendTo(line).html('<div><span style="font-weight:bold">WARNING:</span><span>This function is not intended to dose chemicals in your system.  Please disconnect the injector from the plumbing and place it in a measurement container before continuing.<span><hr style:"background:yellow"></hr>All run-time safety features are disabled when calibrating.</div>');
            line = $('<div></div>').appendTo(dlg).text('Supply the calibration time in seconds below.  Then press the start calibration button to run the pump into a measurement container.');
            line = $('<ul></ul>').appendTo(dlg).css({ fontSize: '8.5pt', marginTop:'4px' });
            $('<li></li>').appendTo(line).text(`Purge all air from the system using consecutive calibration runs.`);
            $('<li></li>').appendTo(line).text(`Once the pump shuts off measure the volume dispensed by the pump to determine the flow rate.`);
            $('<li></li>').appendTo(line).text(`Ensure you have a large enough container to capture all of the liquid dispensed (most often 150+mL/min).`);
            $('<li></li>').appendTo(line).text(`Ensure you multiply or divide the results to achieve exactly one minute of volume for the pump.`);
            $('<li></li>').appendTo(line).text(`Press End Calibration to stop the pump at any time.`);
            
            $('<hr></hr>').appendTo(dlg);
            line = $('<div></div>').addClass('calibrationTime').appendTo(dlg).css({ textAlign: 'center' });
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `time`, labelText: 'Run Time', dataType: 'number', fmtType: '#,##0', min: 0, max: 300, step: 1, value: 60,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '5rem' } }, units: 'seconds'
            });
            line = $('<div></div>').appendTo(dlg).addClass('calibrationStatus').hide().css({ paddingLeft: '2rem', textAlign:'center' });
            $('<label></label>').appendTo(line).text('Time Left:');
            $('<span></span>').css({ display: 'inline-block', width: '5rem', paddingLeft: '.25rem' }).appendTo(line);
            dlg.css({ overflow: 'visible' });
            dlg.addClass('chemCalibrateStatus');
            dlg.attr('data-chemical', chemType);
            dlg[0].dataBind = (data) => {
                var btnCal = dlg.find('#btnCalibrate');
                var btnCancel = dlg.find(`#btnCancel`);
                if (typeof data.end === 'undefined') {
                    dlg.find('div.calibrationTime').hide();
                    btnCancel.hide();
                    btnCal[0].buttonText('End Calibration');
                    dlg.find('div.calibrationStatus').show();
                    dlg.find('div.calibrationStatus > span').text(dataBinder.formatDuration((data.time - data.timeDosed), '#,##0'));
                    dlg.attr('data-calibrating', true);
                }
                else {
                    dlg.find('div.calibrationTime').show();
                    btnCancel.show();
                    btnCal[0].buttonText('Start Calibration');
                    dlg.find('div.calibrationStatus').hide();
                    dlg.attr('data-calibrating', false);
                }
            };
        },
        _buildPumpPanel: function (remServers, type) {
            var self = this, o = self.options, el = self.element;
            var grpPump = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            let binding = type.toLowerCase() + '.pump.';
            let tankBinding = type.toLowerCase() + '.tank.';
            $('<legend></legend>').text(`${type} Pump`).appendTo(grpPump);
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}type`, value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Pump Type', style: { whiteSpace: 'nowrap' } }],
                items: o.pumpTypes,
                //items: [{ val: 0, name: 'none', desc: 'No Pump' }, { val: 1, name: 'relay', desc: 'Relay Pump' }, { val: 2, name: 'ezo-pmp', desc: 'Atlas EZO-PMP' }],
                inputAttrs: { style: { width: '8.5rem' } }
            }).on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                evt.newItem.ratedFlow ? grp.find(`div[data-bind$=".ratedFlow"]`).show() : grp.find(`div[data-bind$=".ratedFlow"]`).hide();
                evt.newItem.ratedFlow ? grp.find('div.picActionButton.calibrate').show() : grp.find('div.picActionButton.calibrate').hide();
                evt.newItem.tank ? grp.find('div.pnl-tank-size').show() : grp.find('div.pnl-tank-size').hide();
                evt.newItem.remAddress ? grp.find('.pnl-rem-address').show() : grp.find('.pnl-rem-address').hide();
            });
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}connectionId`,
                bindColumn: 0, displayColumn: 1,
                labelText: 'Connection',
                columns: [{ binding: 'uuid', text: 'uuid', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: remServers,
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).addClass('pnl-rem-address').hide().on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                grp.find('div[data-bind$=".deviceBinding"]').each(function () {
                    this.items(evt.newItem.devices);
                });
            });
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}deviceBinding`,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Device',
                columns: [{ binding: 'binding', text: 'binding', hidden: true }, { binding: 'category', text: 'Category', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Device', style: { whiteSpace: 'nowrap' } }],
                items: [],
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).hide().addClass('pnl-rem-address');

            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.ratedFlow`, labelText: 'Flow', dataType: 'number', fmtType: '#,##0.0#', min: 0, max: 300, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '3.5rem' } }, units: 'mL/min'
            }).hide();
            $('<div></div>').appendTo(line).actionButton({ showLabel: false, icon: '<i class="fas fa-scale-balanced"></i>' }).css({ padding: '2px' }).addClass('calibrate').hide()
                .on('click', function (evt) {
                    // Open up a pump calibration dialog.
                    self._showPumpCalibrateDialog(type);
                });
            line = $('<div></div>').appendTo(grpPump).addClass('pnl-tank-size').hide();
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${tankBinding}capacity`, labelText: 'Tank', dataType: 'number', fmtType: '#,##0.0#', min: 0, max: 300, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '3.5rem' } }
            });
            $('<div></div>').appendTo(line).pickList({
                binding: `${tankBinding}units`, value: 'gal',
                bindColumn: 0, displayColumn: 1,
                labelText: 'Tank Units',
                columns: [{ hidden: true, binding: 'val', text: 'val' }, { binding: 'name', text: 'name', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Description', style: { whiteSpace: 'nowrap' } }],
                items: o.volumeUnits,
                inputAttrs: { style: { width: '2.25rem' } },
                labelAttrs: { style: { display: 'none' } }
            });
            return grpPump;
        },
        _buildControls: async function () {
            var self = this, o = self.options, el = self.element;
            var pnlControllers = el.parents('div.picConfigCategory.cfgChemControllers:first');
            el.addClass('pnl-chemcontroller-hardware');
            var line = $('<div></div>').appendTo(el);
            sec = $('<div></div>').appendTo(line).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildFlowSensorPanel(o.remServers).appendTo(sec).css({ display: 'block' });

            line = $('<div></div>').appendTo(el);
            sec = $('<div></div>').appendTo(line).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildProbePanel(o.remServers, 'pH').appendTo(sec).css({ display: 'block' });
            var grpPump = self._buildPumpPanel(o.remServers, 'pH').appendTo(sec).css({ display: 'block' });

            sec = $('<div></div>').appendTo(line).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildProbePanel(o.remServers, 'ORP').appendTo(sec).css({ display: 'block' });
            grpPump = self._buildPumpPanel(o.remServers, 'ORP').appendTo(sec).css({ display: 'block' });
        }
    });
    $.widget('pic.pnlChlorinatorConfig', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            el[0].dataBind = function (obj) { return self.dataBind(obj); };
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            var isIntelliCenter = (($('body').attr('data-controllertype') || '').toLowerCase() === 'intellicenter');
            var maxNameLength = isIntelliCenter ? 15 : 16;
            el.empty();
            el.addClass('picConfigCategory cfgChlorinator');
            var binding = '';
            var acc = $('<div></div>').appendTo(el).accordian({
                columns: [{ binding: 'name', glyph: 'fas fa-soap', style: { width: '14rem' } },
                { binding: 'type', glyph: '', style: {} }]
            });
            var pnl = acc.find('div.picAccordian-contents');
            var line = $('<div></div>').appendTo(pnl);
            $('<input type="hidden" data-datatype="int"></input>').attr('data-bind', 'id').appendTo(line);
            $('<input type="hidden" data-datatype="int"></input>').attr('data-bind', 'master').appendTo(line);
            $('<div></div>').appendTo(line).inputField({ required: true, labelText: 'Name', binding: binding + 'name', inputAttrs: { maxlength: maxNameLength }, labelAttrs: { style: { width: '3.0rem' } } });
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 2, labelText: 'Body', binding: binding + 'body',
                columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Body', style: { whiteSpace: 'nowrap' } }],
                items: o.bodies, inputAttrs: { style: { width: '5rem' } }, labelAttrs: { style: { marginLeft: '.25rem' } }
            });
            $('<div></div>').appendTo(line).pickList({
                required: true, bindColumn: 0, displayColumn: 1, labelText: 'Port', binding: binding + 'portId', value: 0,
                columns: [{ binding: 'portId', hidden: true, text: 'portId', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Port', style: { whiteSpace: 'nowrap' } }, { binding: 'rs485Port', text: 'Path', style: { whiteSpace: 'nowrap' } }],
                items: o.rs485ports, inputAttrs: { style: { width: '5rem' } }, labelAttrs: { style: { width: '2.25rem', marginLeft: '.25rem' } }
            }).hide();

            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 2, labelText: 'Model', binding: binding + 'model',
                columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Model', style: { whiteSpace: 'nowrap' } }],
                items: o.models, inputAttrs: { style: { width: '8rem' } }, labelAttrs: { style: {  } }
            });
            /* $('<div></div>').appendTo(line).checkbox({ labelText: 'Virtual Controller', binding: 'isVirtual' }).attr('title', 'Check this only if the chlorinator is not being controlled by\r\na pool automation system.').hide(); */
            $('<hr></hr>').appendTo(pnl);

            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Pool Setpoint', binding: binding + 'poolSetpoint', min: 0, max: 100, step: 1, units: '%', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { marginLeft: '4rem', width: '5.9rem', marginRight: '.25rem' } } });
            var spaSetpoint = $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Spa Setpoint', binding: binding + 'spaSetpoint', min: 0, max: 100, step: 1, units: '%', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { marginLeft: '4rem', marginRight: '.25rem' } } });
            // A system without a spa (a single body) has no use for the spa setpoint, so it is hidden; the value is kept as it is.
            var hasSpa = (o.bodies || []).some(function (b) { return b.name === 'spa' || b.name === 'body2' || b.name === 'poolspa'; });
            if (!hasSpa) spaSetpoint.hide();
            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Super Chlor', binding: binding + 'superChlorHours', min: 1, max: 96, step: 1, units: 'hours', inputAttrs: { maxlength: 4 }, labelAttrs: { style: { marginLeft: '4rem', width: '5.9rem', marginRight: '.25rem' } } });
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Ignore Salt Reading', binding: binding + 'ignoreSaltReading' }).attr('title', `Check this box if you are feeding the salt display reading from a source other than the onboard conductivity probe for the cell.`).css({ marginLeft: '1.7rem' });
            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Salt Target', binding: binding + 'saltTarget', min: 1500, max: 5000, step: 10, units: 'ppm', inputAttrs: { style: { width: '4rem' } }, labelAttrs: { style: { marginLeft: '4rem', width: '5.9rem', marginRight: '.25rem' } } });
            // The cell: its rating and the day it went into service, from which njsPC counts how much chlorine it has made.
            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Cell Rating', binding: binding + 'cellLbsPerDay', min: 0, max: 20, step: 0.01, units: 'lb/day', inputAttrs: { style: { width: '4rem' } }, labelAttrs: { style: { marginLeft: '4rem', width: '5.9rem', marginRight: '.25rem' } } })
                .attr('title', 'Pounds of chlorine a day the cell makes at 100% output. Leave it at the default unless you know your cell differs: the default is the rating PoolMath has for your pool when a share code is set, otherwise the model\'s rating.');
            $('<div></div>').appendTo(line).inputField({ labelText: 'In Service Since', binding: binding + 'cellInstalledDate', inputAttrs: { maxlength: 10, placeholder: 'YYYY-MM-DD', style: { width: '6.5rem' } }, labelAttrs: { style: { marginLeft: '1rem', marginRight: '.25rem' } } })
                .attr('title', 'The day the current cell went into service. Changing it, or the rating, counts the cell usage again from this day.');
            // How the cell makes its chlorine: in cycles of this length, current for the set % of each one. 0 counts each hour by its mean output.
            line = $('<div></div>').appendTo(pnl);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, labelText: 'Cell Cycle', binding: binding + 'cycleHours', min: 0, max: 24, step: 0.5, units: 'hours', inputAttrs: { style: { width: '4rem' } }, labelAttrs: { style: { marginLeft: '4rem', width: '5.9rem', marginRight: '.25rem' } } })
                .attr('title', 'Many cells make chlorine in cycles: current flows for the set % of each cycle (for example 3 hours). With a cycle length, the cell usage is counted by its cycles from the times its power came on and went off. 0 counts each hour by its average output.');
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Restarts at Power-On', binding: binding + 'cycleRestartsOnPower' }).css({ marginLeft: '1rem' })
                .attr('title', 'Check this box if the cell starts a new cycle whenever its power comes on.');
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Current First', binding: binding + 'burstFirst' }).css({ marginLeft: '1rem' })
                .attr('title', 'Check this box if the current flows at the start of each cycle; clear it if it flows at the end.');
            self._elCellUsage = $('<div></div>').appendTo(pnl).css({ fontSize: '.85em', color: '#666', margin: '.2rem 0 .3rem 4rem' }).hide();
            var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(pnl);
            var btnSave = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Save Chlorinator', icon: '<i class="fas fa-save"></i>' });

            btnSave.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                if (isIntelliCenter && typeof v.name === 'string') v.name = v.name.substring(0, 15);
                if (dataBinder.checkRequired(p, true)) {
                    var d = typeof v.cellInstalledDate === 'string' ? v.cellInstalledDate.trim() : '';
                    if (d !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(d)) {
                        $.pic.modalDialog.createConfirm('dlgChlorCellDate', { message: 'Enter the In Service Since date as YYYY-MM-DD, or leave it empty.', width: '350px', height: 'auto', title: 'Cell Date', buttons: [{ text: 'OK', icon: '<i class="fas fa-check"></i>', click: function () { $.pic.modalDialog.closeDialog(this); } }] });
                        return;
                    }
                    self._confirmAndSaveChlorinator(v);
                }
            });
            var btnDetails = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Details', icon: '<i class="fas fa-circle-info"></i>' }).addClass('chlorDetails').attr('title', 'Shows the latest message of each kind received from the chlorinator over RS485.');
            btnDetails.on('click', function (e) {
                var v = dataBinder.fromElement($(e.target).parents('div.picAccordian-contents:first'));
                if (v.id > 0) self._showDetails(v.id, v.name);
            });
            var btnDelete = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Delete Chlorinator', icon: '<i class="fas fa-trash"></i>' });
            btnDelete.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                $.pic.modalDialog.createConfirm('dlgConfirmDeleteFeature', {
                    message: 'Are you sure you want to delete Chlorinator ' + v.name + '?',
                    width: '350px',
                    height: 'auto',
                    title: 'Confirm Delete Chlorinator',
                    buttons: [{
                        text: 'Yes', icon: '<i class="fas fa-trash"></i>',
                        click: function () {
                            $.pic.modalDialog.closeDialog(this);
                            if (v.id <= 0) p.parents('div.picConfigCategory.cfgChlorinator:first').remove();
                            else {
                                $.deleteApiService('/config/chlorinator', v, 'Deleting Chlorinator...', function (c, status, xhr) {
                                    p.parents('div.picConfigCategory.cfgChlorinator:first').remove();
                                });
                            }
                        }
                    },
                    {
                        text: 'No', icon: '<i class="far fa-window-close"></i>',
                        click: function () { $.pic.modalDialog.closeDialog(this); }
                    }]
                });
            });

        },
        // The latest message of each kind njsPC has received from the chlorinator over RS485 since it
        // started, with what each means where that is known and the raw packet.
        _showDetails: function (id, name) {
            var self = this;
            $.getApiService('/state/chlorinator/' + id + '/rs485', null, 'Loading chlorinator details...', function (d) {
                d = d || {};
                var records = Array.isArray(d.records) ? d.records : [];
                var fmtTime = function (iso) { return iso ? new Date(iso).toLocaleString() : 'never'; };
                var fmtAge = function (iso) {
                    var s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
                    return s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's ago' : Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm ago';
                };
                var buttons = [
                    { text: 'Refresh', icon: '<i class="fas fa-rotate"></i>', click: function () { $.pic.modalDialog.closeDialog(this); self._showDetails(id, name); } },
                    { text: 'Close', icon: '<i class="far fa-window-close"></i>', click: function () { $.pic.modalDialog.closeDialog(this); } }
                ];
                var dlg = $.pic.modalDialog.createDialog('dlgChlorinatorDetails', { width: '760px', height: 'auto', title: (name || d.name || 'Chlorinator') + ' Details', buttons: buttons });
                var wrap = $('<div></div>').css({ maxHeight: '26rem', overflowY: 'auto', padding: '.25rem' }).appendTo(dlg);
                $('<div></div>').css({ padding: '0 0 .4rem .25rem' }).text('Last heard from the chlorinator: ' + fmtTime(d.lastComm) + (d.lastComm ? ' (' + fmtAge(d.lastComm) + ')' : '')).appendTo(wrap);
                if (records.length === 0) {
                    $('<div></div>').css({ padding: '.5rem', fontStyle: 'italic' }).text('No messages have been received from this chlorinator since njsPC started.').appendTo(wrap);
                    return;
                }
                $('<div></div>').css({ fontSize: '.85em', color: '#666', padding: '0 0 .4rem .25rem' }).text('The most recent message of each kind seen on the RS485 bus for this chlorinator since njsPC started, in either direction (commands sent to it and responses from it). Times are shown in this browser\'s time zone.').appendTo(wrap);
                var tbl = $('<table></table>').css({ width: '100%', borderCollapse: 'collapse', fontSize: '.85em' }).appendTo(wrap);
                var head = $('<tr></tr>').appendTo($('<thead></thead>').appendTo(tbl));
                ['Action', 'Received', 'Meaning', 'Packet'].forEach(function (t) { $('<th></th>').css({ textAlign: 'left', padding: '.2rem .4rem', borderBottom: '1px solid #999' }).text(t).appendTo(head); });
                var body = $('<tbody></tbody>').appendTo(tbl);
                records.forEach(function (r) {
                    var tr = $('<tr></tr>').appendTo(body);
                    var cell = function (text, extra) { return $('<td></td>').css($.extend({ padding: '.2rem .4rem', borderBottom: '1px solid #ddd', verticalAlign: 'top' }, extra || {})).text(text).appendTo(tr); };
                    cell(r.action);
                    cell(fmtTime(r.receivedAt) + ' (' + fmtAge(r.receivedAt) + ')', { whiteSpace: 'nowrap' });
                    cell(r.description || '');
                    cell('[' + (r.packet || []).join(', ') + ']', { fontFamily: 'monospace', wordBreak: 'break-all' });
                });
            });
        },
        // Actually performs the save.
        _saveChlorinator: function (v) {
            var self = this;
            $.putApiService('/config/chlorinator', v, 'Saving Chlorinator...', function (c, status, xhr) {
                console.log(c);
                self.dataBind(c);
            });
        },
        // If the Pool/Spa Setpoint being saved differs from what's currently in effect, and
        // SWG Assist has a pending step queued, saving cancels it (see
        // ChlorinatorState.onPoolSetpointChanged in njsPC) -- warn before actually submitting,
        // mirroring the same guard on the dashboard's quick-setpoint popover.
        _confirmAndSaveChlorinator: function (v) {
            var self = this;
            var orig = self._data || {};
            var changedSetpoint = (typeof v.poolSetpoint !== 'undefined' && Number(v.poolSetpoint) !== Number(orig.poolSetpoint))
                || (typeof v.spaSetpoint !== 'undefined' && Number(v.spaSetpoint) !== Number(orig.spaSetpoint));
            if (!changedSetpoint) { self._saveChlorinator(v); return; }
            $.getApiService('/state/autoSwg', null, function (result) {
                if (result && result.stepAt) {
                    $.pic.modalDialog.createConfirm('dlgConfirmManualSwgOverrideCfg', {
                        message: 'SWG Assist has a pending step to change the SWG % to ' + result.stepPct + '% on '
                            + new Date(result.stepAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                            + '. Changing the SWG % now will cancel it. Continue?',
                        width: '420px', height: 'auto', title: 'Cancel Pending SWG Assist Step?',
                        buttons: [
                            { text: 'Continue', icon: '<i class="fas fa-check"></i>', click: function () { $.pic.modalDialog.closeDialog(this); self._saveChlorinator(v); } },
                            { text: 'Cancel', icon: '<i class="far fa-window-close"></i>', click: function () { $.pic.modalDialog.closeDialog(this); } }
                        ]
                    });
                }
                else self._saveChlorinator(v);
            });
        },
        dataBind: function (obj) {
            var self = this, o = self.options, el = self.element;
            var acc = el.find('div.picAccordian:first');
            var cols = acc[0].columns();
            // if (typeof obj.master === 'undefined') el.find('div[data-bind=isVirtual]').show();
            // Details come from a saved chlorinator's RS485 traffic, so a new unsaved one has none.
            el.find('div.chlorDetails').toggle(typeof obj.id === 'number' && obj.id > 0);

            cols[0].elText().text(obj.name || 'Chlorinator');
            if (obj.id === 1 || obj.id === 6) el.find('div.picPickList[data-bind=type]').addClass('disabled');
            console.log(obj);
            el.attr('data-master', obj.master || 0);
            let pid = el.find('div[data-bind^=portId]');
            if (obj.master === 1) {
                pid.show();
            }
            else {
                pid.hide();
                obj.portId = 0; // Force the port id to be the OCP.
            }
            // the cycle settings' defaults when none was saved: no cycles, restarting at power-on, current first
            obj = $.extend({ cycleHours: 0, cycleRestartsOnPower: true, burstFirst: true }, obj);
            dataBinder.bind(el, obj);
            self._data = obj;
            self._loadCellUsage(obj);
        },
        // The cell's rating in effect (the default when none is set) and what the cell has made, from njsPC. Hidden when njsPC does not have them.
        _loadCellUsage: function (obj) {
            var self = this, el = self.element;
            if (!self._elCellUsage) return;
            self._elCellUsage.hide();
            if (!obj || !(obj.id > 0)) return;
            $.getApiService('/state/chlorinator/usage?id=' + obj.id, null, function (u, status, xhr) {
                if (!u || typeof u !== 'object') return;
                if (!(obj.cellLbsPerDay > 0) && u.lbsPerDay > 0) dataBinder.bind(el, { cellLbsPerDay: u.lbsPerDay });
                if (!(u.pounds > 0 || u.hours > 0)) return;
                var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(u.installedDate || '');
                var since = d ? new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3])).toLocaleDateString([], { dateStyle: 'medium' }) : (u.since ? new Date(u.since).toLocaleDateString([], { dateStyle: 'medium' }) : '');
                var run = typeof u.runHours === 'number' ? ', ' + u.runHours.toFixed(1) + ' h enabled' : '';
                var est = u.estimatedPounds > 0 ? ' About ' + u.estimatedPounds.toFixed(2) + ' lb of that is an estimate from the SWG entries in your PoolMath log, for the time before the output log began.' : '';
                if (u.cycleHours > 0 && u.cycleSince) est += ' Counted by ' + u.cycleHours + '-hour cycles since ' + new Date(u.cycleSince).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ', by average output before that.';
                self._elCellUsage.text('Cell has made ' + u.pounds.toFixed(2) + ' lb of chlorine (' + u.hours.toFixed(1) + ' full-output hours' + run + ')' + (since ? ', counted since ' + since : '') + '.' + est)
                    .attr('title', 'Full-output hours are the hours the cell would have needed at 100% output to make this much chlorine: an hour at 50% counts as half an hour, so this is a measure of work done. Hours enabled is how long the setting was above 0: the cell makes its chlorine in bursts, on for the set % of each cycle, so it is energized for only part of that time. Hours in which the chlorinator reported low flow, very low salt, high current, low voltage or low water temperature are not counted in either. Hours in which it had stopped reporting are not counted either, except for a cell counted by cycles: its power log says when it had power, so an hour with its power on still counts.').show();
            });
        }
    });
    $.widget('pic.pnlChemControllerConfig', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            el[0].dataBind = function (obj) { return self.dataBind(obj); };
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            var isIntelliCenter = (($('body').attr('data-controllertype') || '').toLowerCase() === 'intellicenter');
            var maxNameLength = isIntelliCenter ? 15 : 16;
            el.empty();
            el.addClass('picConfigCategory cfgChemController');
            var binding = '';
            var acc = $('<div></div>').appendTo(el).accordian({
                columns: [{ binding: 'name', glyph: 'fas fa-flask', style: { width: '14rem' } },
                { binding: 'type', glyph: '', style: {} }]
            });

            var pnl = acc.find('div.picAccordian-contents');
            var line = $('<div></div>').appendTo(pnl);
            $('<input type="hidden" data-datatype="int"></input>').attr('data-bind', 'id').appendTo(line);
            $('<div></div>').appendTo(line).inputField({ required: true, labelText: 'Name', binding: binding + 'name', inputAttrs: { maxlength: maxNameLength }, labelAttrs: { style: {} } });
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 2, labelText: 'Type', binding: binding + 'type',
                columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Type', style: { whiteSpace: 'nowrap' } }],
                items: o.types, inputAttrs: { style: { width: '5rem' } }, labelAttrs: { style: { marginLeft: '.25rem' } }
            }).hide();
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 2, labelText: 'Body', binding: binding + 'body',
                columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Body', style: { whiteSpace: 'nowrap' } }],
                items: o.bodies, inputAttrs: { style: { width: '5rem' } }, labelAttrs: { style: { marginLeft: '.25rem' } }
            });

            var addresses = [];
            for (var i = 1; i <= 16; i++) addresses.push({ val: i + 143, desc: i });
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 1, labelText: 'Address', binding: binding + 'address',
                columns: [{ binding: 'val', hidden: true, text: 'Address' }, { binding: 'desc', text: 'Address' }],
                items: addresses, inputAttrs: { style: { width: '3rem' } }, labelAttrs: { style: { marginLeft: '.25rem' } }
            });
            $('<div></div>').appendTo(line).checkbox({
                labelText: 'Intellichem Standalone',
                binding: binding + 'intellichemStandalone'
            }).addClass('pnl-intellichem-standalone')
              .hide();
            var standaloneTipMessage = 'Standalone mode keeps IntelliChem communication active even when the pool body is off. Use for Intellichem-only systems.';
            var standaloneInfo = $('<span></span>').appendTo(line)
                .addClass('pnl-intellichem-standalone')
                .css({ marginLeft: '.25rem', cursor: 'help', display: 'none' })
                .attr('tabindex', 0)
                .attr('data-tip-message', standaloneTipMessage);
            $('<i class="fas fa-info-circle"></i>').appendTo(standaloneInfo);
            var showStandaloneTip = function () {
                $.pic.fieldTip.clearTips(line);
                var tipMessage = standaloneInfo.attr('data-tip-message') || standaloneTipMessage;
                var tipContent = $('<div></div>').css({
                    maxWidth: '22rem',
                    whiteSpace: 'normal',
                    lineHeight: '1.25rem'
                }).text(tipMessage);
                $.pic.fieldTip.showTip(line, {
                    field: standaloneInfo,
                    message: tipContent,
                    closeAfter: 5000,
                    placement: { my: 'right top', at: 'right bottom+8' }
                });
                setTimeout(function () {
                    line.find('div.picFieldTip:last')
                        .addClass('intellichem-standalone-tip')
                        .removeClass('left right')
                        .addClass('bottom');
                }, 0);
            };
            standaloneInfo
                .on('mouseenter focusin click', function (evt) {
                    evt.stopPropagation();
                    showStandaloneTip();
                });
            $('<hr></hr>').appendTo(pnl);
            $('<div></div>').appendTo(pnl).addClass('pnl-chemcontroller-type');

            var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(pnl);
            var btnSave = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Save Controller', icon: '<i class="fas fa-save"></i>' });
            btnSave.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                if (isIntelliCenter && typeof v.name === 'string') v.name = v.name.substring(0, 15);
                console.log(v);
                if (dataBinder.checkRequired(p)) {
                    $.putApiService('/config/chemController', v, 'Chem Controller...', function (c, status, xhr) {
                        self.dataBind(c);
                    });
                }
            });
            var btnDelete = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Delete Controller', icon: '<i class="fas fa-trash"></i>' });
            btnDelete.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                $.pic.modalDialog.createConfirm('dlgConfirmDeleteController', {
                    message: 'Are you sure you want to delete controller ' + v.name + '?',
                    width: '350px',
                    height: 'auto',
                    title: 'Confirm Delete Controller',
                    buttons: [{
                        text: 'Yes', icon: '<i class="fas fa-trash"></i>',
                        click: function () {
                            $.pic.modalDialog.closeDialog(this);
                            if (v.id <= 0) p.parents('div.picConfigCategory.cfgChemController:first').remove();
                            else {
                                $.deleteApiService('/config/chemController', v, 'Deleting Chem Controller...', function (c, status, xhr) {
                                    p.parents('div.picConfigCategory.cfgChemController:first').remove();
                                });
                            }
                        }
                    },
                    {
                        text: 'No', icon: '<i class="far fa-window-close"></i>',
                        click: function () { $.pic.modalDialog.closeDialog(this); }
                    }]
                });
            });

        },
        dataBind: function (obj) {
            var self = this, o = self.options, el = self.element;
            var acc = el.find('div.picAccordian:first');
            var cols = acc[0].columns();
            cols[0].elText().text(obj.name);
            var type = o.types.find(elem => elem.val === obj.type);
            var standaloneSupported = typeof o.intellichemStandaloneSupported !== 'undefined'
                ? makeBool(o.intellichemStandaloneSupported)
                : (($('body').attr('data-controllertype') || '').toLowerCase() === 'nixie');
            var standaloneEnabledMessage = 'Standalone mode keeps IntelliChem communication active even when the pool body is off. Use for Intellichem-only systems.';
            var standaloneUnsupportedMessage = 'Standalone mode is only available when Nixie directly controls IntelliChem.';
            cols[1].elText().text(typeof type !== 'undefined' ? type.desc : 'Controller');

            var ctype = el.attr('data-controllertype');
            if (el.attr('data-controllertype') !== type.name) {
                var pnl = el.find('div.pnl-chemcontroller-type');
                el.attr('data-controllerType', type.name);
                pnl.empty();
                console.log(obj);
                var tabBar = $('<div></div>').appendTo(pnl).tabBar();
                var tab = tabBar[0].addTab({ id: 'tabSetpoints', text: 'Setpoints' });
                $('<div></div>').appendTo(tab).pnlChemSetpoints(o);
                if (type.name === 'rem') {
                    tab = tabBar[0].addTab({ id: 'tabPhSettings', text: 'pH Settings' });
                    el.find('div[data-bind="borates"]').show();
                    $('<div></div>').appendTo(tab).pnlChemPhSettings(o);
                    tab = tabBar[0].addTab({ id: 'tabORPSettings', text: 'ORP Settings' });
                    $('<div></div>').appendTo(tab).pnlChemORPSettings(o);
                }
                tab = tabBar[0].addTab({ id: 'tabAlarms', text: 'Alarms' });
                $('<div></div>').appendTo(tab).pnlChemAlarmSettings(o);
                if (type.name === 'rem') {
                    tab = tabBar[0].addTab({ id: 'tabHardware', text: 'Hardware' });
                    $('<div></div>').appendTo(tab).pnlChemHardware(o);
                }
                if (type.name === 'rem' && (typeof obj.orp === 'undefined' || typeof obj.ph === 'undefined' ||
                    typeof obj.ph.pump === 'undefined' || typeof obj.orp.pump === 'undefined' ||
                    typeof obj.orp.pump.type === 'undefined' || typeof obj.ph.pump.type === 'undefined' || obj.id <= 0))
                    tabBar[0].selectTabById('tabHardware');
                else
                    tabBar[0].selectTabById('tabSetpoints');

                //obj.orpPumpType = typeof obj.orpPumpType !== 'undefined' ? obj.orpPumpType : 0;
                //obj.phPumpType = typeof obj.phPumpType !== 'undefined' ? obj.phPumpType : 0;
                //obj.phDoseBy = typeof obj.phDoseBy !== 'undefined' ? obj.phDoseBy : 0;
                //obj.orpDoseBy = typeof obj.phDoseBy !== 'undefined' ? obj.phDoseBy : 0;
                //obj.phStartDelay = typeof obj.phStartDelay !== 'undefined' ? obj.phStartDelay : 0.5;
                //obj.orpStartDelay = typeof obj.orpStartDelay !== 'undefined' ? obj.orpStartDelay : 0.5;
                //obj.phMixHours = typeof obj.phMixHours !== 'undefined' ? obj.phMixHours : 1;
                //obj.orpMixHours = typeof obj.orpMixHours !== 'undefined' ? obj.orpMixHours : 1;
                var phRange = type.ph || { min: 7.2, max: 7.6 };
                let sp = el.find('div[data-bind="ph.setpoint"]').each(function () {
                    this.options(phRange);
                });
            }
            if (typeof obj.ph === 'undefined') obj.ph = {
                mixingTime: 60, maxDosingTime: 20, pump: {}, probe: {}, tank: {}
            };
            if (typeof obj.orp === 'undefined') obj.orp = {
                mixingTime: 60, maxDosingTime: 20, pump: {}, probe: {}, tank: {}
            };
            if (typeof obj.intellichemStandalone === 'undefined') obj.intellichemStandalone = false;
            self.splitSeconds('mixingTime', obj.ph, obj.ph.mixingTime);
            self.splitSeconds('mixingTime', obj.orp, obj.orp.mixingTime);
            self.splitSeconds('maxDosingTime', obj.ph, obj.ph.maxDosingTime);
            self.splitSeconds('maxDosingTime', obj.orp, obj.orp.maxDosingTime);
            el.find('div.picCheckbox[data-bind="intellichemStandalone"]').each(function () {
                if (type.name === 'intellichem') {
                    $(this).show();
                    if (typeof this.disabled === 'function') this.disabled(!standaloneSupported);
                    if (!standaloneSupported && typeof this.val === 'function') this.val(false);
                }
                else $(this).hide();
            });
            el.find('span.pnl-intellichem-standalone').each(function () {
                if (type.name === 'intellichem') {
                    $(this).show();
                    var tip = standaloneSupported ? standaloneEnabledMessage : standaloneUnsupportedMessage;
                    $(this).attr('data-tip-message', tip);
                }
                else $(this).hide();
            });
            if (type.hasAddress) {
                el.find('*[data-bind="address"]').each(function () {
                    $(this).show();
                    if (typeof this['required'] === 'function') this.required(true);
                });
            }
            else {
                el.find('*[data-bind="address"]').each(function () {
                    $(this).hide();
                    if (typeof this['required'] === 'function') this.required(false);
                });
            }
            dataBinder.bind(el, obj);
            //setTimeout(function () { dataBinder.bind(el, obj) }, 2000);
        },
        splitSeconds: function (name, obj, seconds) {
            var hours = Math.floor(seconds / 3600);
            var minutes = Math.floor((seconds - (hours * 3600)) / 60);
            var secs = Math.floor((seconds - (hours * 3600) - (minutes * 60)));
            obj[`${name}Hours`] = hours || 0;
            obj[`${name}Minutes`] = minutes || 0;
            obj[`${name}Seconds`] = secs || 0;
        },
        combineSeconds: function (name, obj) {
            obj[`${name}Time`] =
                ((typeof obj[`${name}Hours`] === 'number' ? obj[`${name}Hours`] : 0) * 3600)
                + ((typeof obj[`${name}Minutes`] === 'number' ? obj[`${name}Minutes`] : 0) * 60)
                + (typeof obj[`${name}Seconds`] === 'number' ? obj[`${name}Seconds`] : 0);
        }

    });
    $.widget('pic.pnlChemDoserConfig', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
            el[0].dataBind = function (obj) { return self.dataBind(obj); };
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            var isIntelliCenter = (($('body').attr('data-controllertype') || '').toLowerCase() === 'intellicenter');
            var maxNameLength = isIntelliCenter ? 15 : 16;
            el.empty();
            el.addClass('picConfigCategory cfgChemDoser');
            var binding = '';
            var acc = $('<div></div>').appendTo(el).accordian({
                columns: [{ binding: 'name', glyph: 'fas fa-syringe', style: { width: '14rem' } },
                { binding: 'type', glyph: '', style: {} }]
            });

            var pnl = acc.find('div.picAccordian-contents');
            var line = $('<div></div>').appendTo(pnl);
            $('<input type="hidden" data-datatype="int"></input>').attr('data-bind', 'id').appendTo(line);
            $('<div></div>').appendTo(line).inputField({ required: true, labelText: 'Name', binding: binding + 'name', inputAttrs: { maxlength: maxNameLength }, labelAttrs: { style: {} } });
            $('<div></div>').appendTo(line).pickList({
                required: true,
                bindColumn: 0, displayColumn: 2, labelText: 'Body', binding: binding + 'body',
                columns: [{ binding: 'val', hidden: true, text: 'Id', style: { whiteSpace: 'nowrap' } }, { binding: 'name', hidden: true, text: 'Code', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Body', style: { whiteSpace: 'nowrap' } }],
                items: o.bodies, inputAttrs: { style: { width: '5rem' } }, labelAttrs: { style: { marginLeft: '.25rem' } }
            });

            $('<hr></hr>').appendTo(pnl);
            $('<div></div>').appendTo(pnl).addClass('pnl-chemdoser-type');

            var btnPnl = $('<div class="picBtnPanel btn-panel"></div>').appendTo(pnl);
            var btnSave = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Save Doser', icon: '<i class="fas fa-save"></i>' });
            btnSave.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                if (isIntelliCenter && typeof v.name === 'string') v.name = v.name.substring(0, 15);
                console.log(v);
                if (dataBinder.checkRequired(p, true)) {
                    $.putApiService('/config/chemDoser', v, 'Chem Doser...', function (c, status, xhr) {
                        self.dataBind(c);
                    });
                }
            });
            var btnDelete = $('<div></div>').appendTo(btnPnl).actionButton({ text: 'Delete Doser', icon: '<i class="fas fa-trash"></i>' });
            btnDelete.on('click', function (e) {
                var p = $(e.target).parents('div.picAccordian-contents:first');
                var v = dataBinder.fromElement(p);
                $.pic.modalDialog.createConfirm('dlgConfirmDeleteDoser', {
                    message: 'Are you sure you want to delete doser ' + v.name + '?',
                    width: '350px',
                    height: 'auto',
                    title: 'Confirm Delete Doser',
                    buttons: [{
                        text: 'Yes', icon: '<i class="fas fa-trash"></i>',
                        click: function () {
                            $.pic.modalDialog.closeDialog(this);
                            if (v.id <= 0) p.parents('div.picConfigCategory.cfgChemController:first').remove();
                            else {
                                $.deleteApiService('/config/chemDoser', v, 'Deleting Chem Doser...', function (c, status, xhr) {
                                    p.parents('div.picConfigCategory.cfgChemDoser:first').remove();
                                });
                            }
                        }
                    },
                    {
                        text: 'No', icon: '<i class="far fa-window-close"></i>',
                        click: function () { $.pic.modalDialog.closeDialog(this); }
                    }]
                });
            });

        },
        dataBind: function (obj) {
            var self = this, o = self.options, el = self.element;
            var acc = el.find('div.picAccordian:first');
            var cols = acc[0].columns();
            cols[0].elText().text(obj.name);
            cols[1].elText().text(obj.chemType);

            var ctype = el.attr('data-controllertype');
            if (el.attr('data-controllertype') !== 'chemDoser') {
                var pnl = el.find('div.pnl-chemdoser-type');
                el.attr('data-controllerType', 'chemDoser');
                pnl.empty();
                var tabBar = $('<div></div>').appendTo(pnl).tabBar();
                var tab = tabBar[0].addTab({ id: 'tabDosing', text: 'Dosing Parameters' });
                $('<div></div>').appendTo(tab).pnlDoserDoseSettings(o);
                tab = tabBar[0].addTab({ id: 'tabAlarms', text: 'Alarms' });
                $('<div></div>').appendTo(tab).pnlDoserAlarmSettings(o);
                tab = tabBar[0].addTab({ id: 'tabHardware', text: 'Hardware' });
                $('<div></div>').appendTo(tab).pnlDoserHardware(o);
                if (typeof obj.pump === 'undefined' || obj.pump.type === 0)
                    tabBar[0].selectTabById('tabHardware');
                else
                    tabBar[0].selectFirstVisibleTab();
            }
            self.splitSeconds('mixingTime', obj, obj.mixingTime);
            self.splitSeconds('maxDosingTime', obj, obj.maxDosingTime);
            dataBinder.bind(el, obj);
        },
        splitSeconds: function (name, obj, seconds) {
            var hours = Math.floor(seconds / 3600);
            var minutes = Math.floor((seconds - (hours * 3600)) / 60);
            var secs = Math.floor((seconds - (hours * 3600) - (minutes * 60)));
            obj[`${name}Hours`] = hours || 0;
            obj[`${name}Minutes`] = minutes || 0;
            obj[`${name}Seconds`] = secs || 0;
        },
        combineSeconds: function (name, obj) {
            obj[`${name}Time`] =
                ((typeof obj[`${name}Hours`] === 'number' ? obj[`${name}Hours`] : 0) * 3600)
                + ((typeof obj[`${name}Minutes`] === 'number' ? obj[`${name}Minutes`] : 0) * 60)
                + (typeof obj[`${name}Seconds`] === 'number' ? obj[`${name}Seconds`] : 0);
        }

    });
    $.widget('pic.pnlDoserHardware', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildFlowSensorPanel: function (remServers) {
            var self = this, o = self.options, el = self.element;
            var grpSensor = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            let binding = 'flowSensor.';
            $('<legend></legend>').text(`Flow Sensor`).appendTo(grpSensor);
            var sec = $('<div></div>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(grpSensor);
            var line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}type`, value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Pump Type', style: { whiteSpace: 'nowrap' } }],
                items: o.flowSensorTypes,
                inputAttrs: { style: { width: '8.5rem' } }
            }).on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                evt.newItem.remAddress ? grp.find('.pnl-rem-address').show() : grp.find('.pnl-rem-address').hide();
                if (evt.newItem.val === 4) grp.find('div[data-bind$=minimumPressure]').show();
                else grp.find('div[data-bind$=minimumPressure]').hide();
                if (evt.newItem.val === 2) grp.find('div[data-bind$=minimumFlow]').show();
                else grp.find('div[data-bind$=minimumFlow]').hide();
            });
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}connectionId`,
                bindColumn: 0, displayColumn: 1,
                labelText: 'Connection',
                columns: [{ binding: 'uuid', text: 'uuid', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: remServers,
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).addClass('pnl-rem-address').hide().on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                grp.find('div[data-bind$=".deviceBinding"]').each(function () {
                    this.items(evt.newItem.devices);
                });
            });
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}deviceBinding`,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Device',
                columns: [{ binding: 'binding', text: 'binding', hidden: true }, { binding: 'category', text: 'Category', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Device', style: { whiteSpace: 'nowrap' } }],
                items: [],
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).hide().addClass('pnl-rem-address');
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.minimumFlow`, labelText: 'Min Flow', dataType: 'number', fmtType: '#,##0.0#', min: 1, max: 140, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '6.2rem' } }, units: 'gpm'
            }).hide();
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.minimumPressure`, labelText: 'Min Pressure', dataType: 'number', fmtType: '#,##0.0#', min: 1, max: 30, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '7rem' } }, units: 'psi'
            }).hide();

            sec = $('<div></div>').addClass('warning-message').css({ display: 'inline-block', verticalAlign: 'top', width: '16.5rem', fontSize: '8.5pt', marginLeft: '1rem' }).appendTo(grpSensor);
            $('<div></div>').appendTo(sec).html('<div><span style="font-weight:bold">WARNING:</span><span> It is highly advisable that you install and specify a flow detection sensor.  This will ensure there is proper flow prior to turning on any of the dosing pumps.  Chemical dispensed while the pump is not running could result in equipment damage or risk to bathers.<span></div>');
            return grpSensor;

        },
        _showPumpCalibrateDialog: function (chemType) {
            var self = this, o = self.options, el = self.element;
            var dlg = $.pic.modalDialog.createDialog('dlgCalibrateChemPump', {
                message: 'Calibrate Chemistry Pump',
                width: '400px',
                height: 'auto',
                title: 'Calibrate Chemistry Pump',
                position: { my: "center top", at: "center top", of: document },

                buttons: [{
                    id: 'btnCalibrate',
                    text: 'Start Calibration', icon: '<i class="fas fa-fill-drip"></i>',
                    click: function () {
                        var cal = dataBinder.fromElement(dlg);
                        var chem = dataBinder.fromElement(el.parents('div.cfgChemDoser:first'));
                        cal.id = chem.id;
                        cal.chemType = chemType.toLowerCase();
                        var btnCal = dlg.find('#btnCalibrate');
                        var btnCancel = dlg.find(`#btnCancel`);
                        if (makeBool(dlg.attr('data-calibrating')) === true) {
                            $.putApiService('/state/chemDoser/cancelDosing', cal, function (c, status, xhr) {
                                dlg.attr('data-calibrating', false);
                                dlg.find('div.calibrationTime').show();
                                btnCancel.show();
                                btnCal[0].buttonText('Start Calibration');
                                dlg.find('div.calibrationStatus').hide();
                            });
                        }
                        else {
                            $.putApiService('/config/chemDoser/calibrateDose', cal, `Running ${chemType} pump for ${cal.time} seconds`, function (data, status, xhr) {
                                dlg.attr('data-calibrating', true);
                                dlg.find('div.calibrationTime').hide();
                                btnCancel.hide();
                                btnCal[0].buttonText('End Calibration');
                                dlg.find('div.calibrationStatus').show();
                                dlg.find('div.calibrationStatus > span').text(dataBinder.formatDuration(cal.time, '#,##0'));
                            });
                        }
                    }
                },
                {
                    id: 'btnCancel',
                    text: 'Cancel', icon: '<i class="far fa-window-close"></i>',
                    click: function () { $.pic.modalDialog.closeDialog(this); }
                }]
            });
            var line = $('<div></div>').addClass('warning-message').css({ display: 'inline-block', verticalAlign: 'top', width: '22rem', fontSize: '8.5pt', marginLeft: '1rem' }).appendTo(dlg);
            $('<div></div>').appendTo(line).html('<div><span style="font-weight:bold">WARNING:</span><span>This function is not intended to dose chemicals in your system.  Please disconnect the injector from the plumbing and place it in a measurement container before continuing.<span><hr style:"background:yellow"></hr>All run-time safety features are disabled when calibrating.</div>');
            line = $('<div></div>').appendTo(dlg).text('Supply the calibration time in seconds below.  Then press the start calibration button to run the pump into a measurement container.');
            line = $('<ul></ul>').appendTo(dlg).css({ fontSize: '8.5pt', marginTop: '4px' });
            $('<li></li>').appendTo(line).text(`Purge all air from the system using consecutive calibration runs.`);
            $('<li></li>').appendTo(line).text(`Once the pump shuts off measure the volume dispensed by the pump to determine the flow rate.`);
            $('<li></li>').appendTo(line).text(`Ensure you have a large enough container to capture all of the liquid dispensed (most often 150+mL/min).`);
            $('<li></li>').appendTo(line).text(`Ensure you multiply or divide the results to achieve exactly one minute of volume for the pump.`);
            $('<li></li>').appendTo(line).text(`Press End Calibration to stop the pump at any time.`);

            $('<hr></hr>').appendTo(dlg);
            line = $('<div></div>').addClass('calibrationTime').appendTo(dlg).css({ textAlign: 'center' });
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `time`, labelText: 'Run Time', dataType: 'number', fmtType: '#,##0', min: 0, max: 300, step: 1, value: 60,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '5rem' } }, units: 'seconds'
            });
            line = $('<div></div>').appendTo(dlg).addClass('calibrationStatus').hide().css({ paddingLeft: '2rem', textAlign: 'center' });
            $('<label></label>').appendTo(line).text('Time Left:');
            $('<span></span>').css({ display: 'inline-block', width: '5rem', paddingLeft: '.25rem' }).appendTo(line);
            dlg.css({ overflow: 'visible' });
            dlg.addClass('chemCalibrateStatus');
            dlg.attr('data-chemical', chemType);
            dlg[0].dataBind = (data) => {
                var btnCal = dlg.find('#btnCalibrate');
                var btnCancel = dlg.find(`#btnCancel`);
                if (typeof data.end === 'undefined') {
                    dlg.find('div.calibrationTime').hide();
                    btnCancel.hide();
                    btnCal[0].buttonText('End Calibration');
                    dlg.find('div.calibrationStatus').show();
                    dlg.find('div.calibrationStatus > span').text(dataBinder.formatDuration((data.time - data.timeDosed), '#,##0'));
                    dlg.attr('data-calibrating', true);
                }
                else {
                    dlg.find('div.calibrationTime').show();
                    btnCancel.show();
                    btnCal[0].buttonText('Start Calibration');
                    dlg.find('div.calibrationStatus').hide();
                    dlg.attr('data-calibrating', false);
                }
            };
        },
        _buildPumpPanel: function (remServers, type) {
            var self = this, o = self.options, el = self.element;
            var grpPump = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' });
            let binding = '.pump.';
            let tankBinding = '.tank.';
            $('<legend></legend>').text(`${type} Pump`).appendTo(grpPump);
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}type`, value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ binding: 'val', text: 'val', hidden: true }, { binding: 'name', text: 'name', hidden: true }, { binding: 'desc', text: 'Pump Type', style: { whiteSpace: 'nowrap' } }],
                items: o.pumpTypes,
                //items: [{ val: 0, name: 'none', desc: 'No Pump' }, { val: 1, name: 'relay', desc: 'Relay Pump' }, { val: 2, name: 'ezo-pmp', desc: 'Atlas EZO-PMP' }],
                inputAttrs: { style: { width: '8.5rem' } }
            }).on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                evt.newItem.ratedFlow ? grp.find(`div[data-bind$=".ratedFlow"]`).show() : grp.find(`div[data-bind$=".ratedFlow"]`).hide();
                evt.newItem.ratedFlow ? grp.find('div.picActionButton.calibrate').show() : grp.find('div.picActionButton.calibrate').hide();
                evt.newItem.tank ? grp.find('div.pnl-tank-size').show() : grp.find('div.pnl-tank-size').hide();
                evt.newItem.remAddress ? grp.find('.pnl-rem-address').show() : grp.find('.pnl-rem-address').hide();
            });
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}connectionId`,
                bindColumn: 0, displayColumn: 1,
                labelText: 'Connection',
                columns: [{ binding: 'uuid', text: 'uuid', hidden: true }, { binding: 'name', text: 'Name', style: { whiteSpace: 'nowrap' } }],
                items: remServers,
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).addClass('pnl-rem-address').hide().on('selchanged', function (evt) {
                let grp = $(evt.currentTarget).parents('fieldset:first');
                grp.find('div[data-bind$=".deviceBinding"]').each(function () {
                    this.items(evt.newItem.devices);
                });
            });
            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).pickList({
                binding: `${binding}deviceBinding`,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Device',
                columns: [{ binding: 'binding', text: 'binding', hidden: true }, { binding: 'category', text: 'Category', style: { whiteSpace: 'nowrap' } }, { binding: 'name', text: 'Device', style: { whiteSpace: 'nowrap' } }],
                items: [],
                inputAttrs: { style: { width: '8.5rem' } },
                labelAttrs: { style: { width: '5.4rem' } }
            }).hide().addClass('pnl-rem-address');

            line = $('<div></div>').appendTo(grpPump);
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${binding}.ratedFlow`, labelText: 'Flow', dataType: 'number', fmtType: '#,##0.0#', min: 0, max: 300, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '3.5rem' } }, units: 'mL/min'
            }).hide();
            $('<div></div>').appendTo(line).actionButton({ showLabel: false, icon: '<i class="fas fa-scale-balanced"></i>' }).css({ padding: '2px' }).addClass('calibrate').hide()
                .on('click', function (evt) {
                    // Open up a pump calibration dialog.
                    self._showPumpCalibrateDialog(type);
                });
            line = $('<div></div>').appendTo(grpPump).addClass('pnl-tank-size').hide();
            $('<div></div>').appendTo(line).valueSpinner({
                canEdit: true,
                binding: `${tankBinding}capacity`, labelText: 'Tank', dataType: 'number', fmtType: '#,##0.0#', min: 0, max: 300, step: 0.1,
                inputAttrs: { style: { width: '4rem' } },
                labelAttrs: { style: { width: '3.5rem' } }
            });
            $('<div></div>').appendTo(line).pickList({
                binding: `${tankBinding}units`, value: 'gal',
                bindColumn: 0, displayColumn: 1,
                labelText: 'Tank Units',
                columns: [{ hidden: true, binding: 'val', text: 'val' }, { binding: 'name', text: 'name', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Description', style: { whiteSpace: 'nowrap' } }],
                items: o.volumeUnits,
                inputAttrs: { style: { width: '2.25rem' } },
                labelAttrs: { style: { display: 'none' } }
            });
            return grpPump;
        },
        _buildControls: async function () {
            var self = this, o = self.options, el = self.element;
            var pnlControllers = el.parents('div.picConfigCategory.cfgChemControllers:first');
            el.addClass('pnl-chemcontroller-hardware');
            var line = $('<div></div>').appendTo(el);
            sec = $('<div></div>').appendTo(line).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildFlowSensorPanel(o.remServers).appendTo(sec).css({ display: 'block' });

            line = $('<div></div>').appendTo(el);
            sec = $('<div></div>').appendTo(line).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildPumpPanel(o.remServers, 'Peristaltic').appendTo(sec).css({ display: 'block' });
        }
    });
    $.widget('pic.pnlDoserDoseSettings', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildControls: function () {
            var self = this, o = self.options, el = self.element;
            el.addClass('pnl-chemdoser-dosesettings');
            var sec = $('<div></div>').appendTo(el).css({ display: 'block', verticalAlign: 'top', paddingRight: '1rem' });
            line = $('<div></div>').appendTo(sec);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Dose Enabled', binding: 'enabled' });
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Dose Priority', binding: 'dosePriority' }).css({ marginLeft: '2rem' }).attr('title', 'Check this box to disable other dosers while this doser is dosing.  This includes disabling chlorinators on the body.');
            var grpDose = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(sec);
            $('<legend></legend>').text('Dosing Parameters').appendTo(grpDose);
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-dose-delay');
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'startDelay', labelText: 'Delay', min: 0, max: 59, step: .1, fmtMask: '#,##0.#', dataType: 'number', labelAttrs: { style: { width: '3rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'min after pump start' });
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-dose-volume');
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'dosingVolume', labelText: 'Dose', min: 0, max: 9999, dataType: 'number', fmtMask: "#,##0", labelAttrs: { style: { width: '3rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL per Dose' });
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'mixingTimeHours', labelText: 'Every', min: 0, max: 23, dataType: 'number', labelAttrs: { style: { width: '3rem' } }, inputAttrs: { style: { width: '3rem' } }, units: 'hrs' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'mixingTimeMinutes', labelText: 'Minutes', min: 0, max: 59, dataType: 'number', labelAttrs: { style: { display: 'none' } }, inputAttrs: { style: { width: '2.1rem' } }, style: { marginLeft: '.15rem' }, units: 'min' });
            line = $('<div></div>').appendTo(grpDose);
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Mix only when flow detected', binding: 'flowOnlyMixing' }).css({ }).attr('title', 'Check this box to only mix chemicals when flow is detected.');
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-dose-delay');
            $('<hr></hr>').appendTo(line).css({ margin: '3px' });
            $('<div></div>').appendTo(line).valueSpinner({ canEdit: true, binding: 'maxDailyVolume', labelText: 'Max limit per rolling 24 hours', min: 0, max: 9999, dataType: 'number', fmtMask: '#,##0', labelAttrs: { style: { marginRight: '.15rem' } }, inputAttrs: { style: { width: '3.7rem' } }, units: 'mL' });
            line = $('<div></div>').appendTo(grpDose).addClass('pnl-dose');
            $('<div></div>').appendTo(line).checkbox({ labelText: 'Disable on Freeze', binding: 'disableOnFreeze' }).attr('title', 'Check this box to disable dosing while freeze protection is active.');
            var grpChemical = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(sec);
            $('<legend></legend>').text('Chemical').appendTo(grpChemical);
            line = $('<div></div>').appendTo(grpChemical).addClass('pnl-dose-chemical');
            $('<div></div>').appendTo(line).pickList({
                binding: 'type', value: 0,
                bindColumn: 0, displayColumn: 2,
                labelText: 'Type',
                columns: [{ hidden: true, binding: 'val', text: 'val' }, { hidden: true, binding: 'name', text: 'name', style: { whiteSpace: 'nowrap' } }, { binding: 'desc', text: 'Description', style: { whiteSpace: 'nowrap' } }],
                items: o.doserTypes,
                inputAttrs: { style: { width: '7rem' } },
                labelAttrs: { style: { display: 'none' } }
            });
        }
    });
    $.widget('pic.pnlDoserAlarmSettings', {
        options: {},
        _create: function () {
            var self = this, o = self.options, el = self.element;
            self._buildControls();
        },
        _buildRangePanel: function () {
            var self = this, o = self.options, el = self.element;
            var outer = $('<div></div>');
            var tankAlarm = $('<fieldset></fieldset>').css({ display: 'inline-block', verticalAlign: 'top' }).appendTo(outer);;
            $('<legend></legend>').text(`Tank Alarm Settings`).appendTo(tankAlarm);
            var tankLine = $('<div></div>').appendTo(tankAlarm).css({ marginTop: '-7px', width: '16rem', fontSize: '.7rem' }).html(`Set the % for which your tank will trigger the low alarm.`);

            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<span></span>').appendTo(tankLine).css({ width: '5.7rem', display: 'inline-block' });
            $('<label></label>').appendTo(tankLine).css({ width: '5.5rem', display: 'inline-block', textAlign: 'center', marginRight: '.15rem' }).text('Percentage');

            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<hr></hr>').appendTo(tankLine).css({ margin: '2px' });
            tankLine = $('<div></div>').appendTo(tankAlarm);
            $('<div></div>').appendTo(tankLine).checkbox({ labelText: 'Tank', binding: 'tank.alarmEmptyEnabled' }).css({ width: '6.5rem' });
            $('<div></div>').appendTo(tankLine).valueSpinner({ canEdit: true, min: 0, max: 100, step: 1, units: '%', binding: 'tank.alarmEmptyLevel' });
            return outer;
        },
        _buildControls: async function () {
            var self = this, o = self.options, el = self.element;
            var pnlControllers = el.parents('div.picConfigCategory.cfgChemDosers:first');
            el.addClass('pnl-chemDoser-alarms');
            var sec = $('<div></div>').appendTo(el).css({ display: 'inline-block', verticalAlign: 'top' });
            self._buildRangePanel().appendTo(sec).css({ display: 'block' });
        }
    });


})(jQuery);
