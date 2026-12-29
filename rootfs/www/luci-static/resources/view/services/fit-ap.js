'use strict';
'require view';
'require rpc';
'require form';
'require uci';
'require ui';
'require poll';

var callGetStatus = rpc.declare({
	object: 'luci.fit-ap',
	method: 'get_status',
	expect: {}
});

var callRefresh = rpc.declare({
	object: 'luci.fit-ap',
	method: 'refresh',
	expect: {}
});

function fmtUptime(s) {
	s = Number(s) || 0;
	var d = Math.floor(s / 86400);
	var h = Math.floor((s % 86400) / 3600);
	var m = Math.floor((s % 3600) / 60);
	return (d > 0 ? d + '天 ' : '') + h + '小时 ' + m + '分';
}

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('fit_ap'),
			L.resolveDefault(callGetStatus(), { ok: false })
		]);
	},

	renderStatus: function(st, box) {
		box.innerHTML = '';
		if (!st || !st.ok) {
			box.appendChild(E('div', { 'class': 'alert-message warning' }, _('正在初始化瘦 AP 采集数据...')));
			return;
		}

		var hw = st.hw_offload || {};
		var badge = function(ok, text) {
			return E('span', {
				'style': 'display:inline-block;padding:2px 8px;border-radius:10px;font-size:12px;font-weight:600;margin-right:6px;' +
					(ok ? 'background:#e8f5e9;color:#2e7d32;' : 'background:#f5f5f5;color:#777;')
			}, text);
		};

		var summary = E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, _('瘦 AP 运行概览 (纯二层硬件桥接模式)')),
			E('table', { 'class': 'table' }, [
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td', 'style': 'width:180px;' }, E('strong', {}, _('设备型号 / 主机名'))),
					E('td', { 'class': 'td' }, (st.model || '-') + ' · ' + (st.hostname || '-')),
					E('td', { 'class': 'td', 'style': 'width:160px;' }, E('strong', {}, _('运行时长'))),
					E('td', { 'class': 'td' }, fmtUptime(st.uptime))
				]),
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td' }, E('strong', {}, _('管理口 IP (br-lan)'))),
					E('td', { 'class': 'td' }, st.lan_ip || '-'),
					E('td', { 'class': 'td' }, E('strong', {}, _('AC 控制器目标'))),
					E('td', { 'class': 'td' }, st.ac_target || '-')
				]),
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td' }, E('strong', {}, _('硬件转发与卸载'))),
					E('td', { 'class': 'td', 'colspan': '3' }, [
						badge(hw.pe_offload, hw.pe_offload ? 'RTL9617C PE 硬件加速已启用' : 'PE 硬件加速未加载'),
						badge(hw.nf_flow_offload, hw.nf_flow_offload ? 'Flow Offload 已就绪' : 'Flow Offload 未加载'),
						badge(true, _('三层防火墙 / DHCP Server 已精简移除'))
					])
				])
			])
		]);
		box.appendChild(summary);

		var radios = st.radios || [];
		var rRows = [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('接口')),
				E('th', { 'class': 'th' }, _('SSID')),
				E('th', { 'class': 'th' }, _('BSSID')),
				E('th', { 'class': 'th' }, _('信道 / 频宽')),
				E('th', { 'class': 'th' }, _('发射功率')),
				E('th', { 'class': 'th' }, _('底噪')),
				E('th', { 'class': 'th' }, _('在线终端'))
			])
		];
		radios.forEach(function(r) {
			rRows.push(E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td' }, E('strong', {}, r.ifname)),
				E('td', { 'class': 'td' }, r.ssid || '-'),
				E('td', { 'class': 'td' }, r.bssid || '-'),
				E('td', { 'class': 'td' }, 'CH ' + (r.channel || '-') + (r.frequency ? (' (' + r.frequency + ' MHz)') : '')),
				E('td', { 'class': 'td' }, (r.txpower || 0) + ' dBm'),
				E('td', { 'class': 'td' }, (r.noise || 0) + ' dBm'),
				E('td', { 'class': 'td' }, String(r.clients_count || 0))
			]));
		});
		if (!radios.length) {
			rRows.push(E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td', 'colspan': '7', 'style': 'color:#888;' }, _('当前未检测到已启用的无线接口（等待 AC 下发或本地启用无线）'))
			]));
		}
		box.appendChild(E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, _('无线射频状态 (共 %d 个虚拟接口，%d 个在线终端)').format(radios.length, st.total_clients || 0)),
			E('table', { 'class': 'table' }, rRows)
		]));
	},

	render: function(data) {
		var self = this;
		var st = data[1] || {};
		var statusBox = E('div', {});
		this.renderStatus(st, statusBox);

		var refreshBtn = E('button', {
			'type': 'button',
			'class': 'btn cbi-button-action',
			'click': function(ev) {
				ev.target.disabled = true;
				callRefresh().then(function(res) {
					ev.target.disabled = false;
					self.renderStatus(res, statusBox);
				}).catch(function() { ev.target.disabled = false; });
			}
		}, _('立即刷新状态'));

		var m = new form.Map('fit_ap', _('瘦 AP (Fit-AP) 接入配置'),
			_('本固件已精简为纯二层瘦 AP 模式（移除防火墙、NAT、DHCP 服务与代理），仅保留二层桥接与 RTL9617C 硬件转发，等待主路由 AC 统一纳管。'));

		var s = m.section(form.TypedSection, 'globals', _('AC 控制器对接'));
		s.anonymous = true;

		var o = s.option(form.Flag, 'enabled', _('启用 Fit-AP Agent'));
		o.rmempty = false;

		o = s.option(form.Flag, 'discovery', _('自动发现 AC 控制器'), _('优先使用默认网关（主路由）作为 AC 控制器地址'));
		o.rmempty = false;

		o = s.option(form.Value, 'ac_host', _('手动指定 AC IP 地址'), _('留空则通过自动发现/默认网关连接 AC'));
		o.datatype = 'ipaddr';
		o.placeholder = '192.168.1.1';

		o = s.option(form.Value, 'ac_port', _('AC 控制端口'));
		o.datatype = 'port';
		o.default = '8099';

		o = s.option(form.Value, 'report_interval', _('状态上报间隔 (秒)'));
		o.datatype = 'range(5,60)';
		o.default = '10';

		poll.add(function() {
			return L.resolveDefault(callGetStatus(), null).then(function(res) {
				if (res) self.renderStatus(res, statusBox);
			});
		}, 10);

		return m.render().then(function(formEl) {
			return E('div', {}, [
				E('div', { 'style': 'margin-bottom:12px;' }, [ refreshBtn ]),
				statusBox,
				formEl
			]);
		});
	}
});
