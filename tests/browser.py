"""Run from the root with Playwright and Chromium installed."""
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":528,"height":540})
    errors=[]
    p.on('pageerror',lambda e: errors.append(e))
    p.add_script_tag(path="dist/orcon-ventilation-card.js",type="module")
    p.wait_for_function("customElements.get('orcon-ventilation-card') !== undefined")
    p.evaluate("""()=>{
      window.el=document.createElement('orcon-ventilation-card');
      document.body.append(el);
      window.values={indoor_humidity:47,outdoor_humidity:61,indoor_temperature:22,outdoor_temperature:5,supply_temperature:19,exhaust_temperature:8,supply_flow:180,exhaust_flow:150,bypass_position:'off',fan_info:'Auto',supply_fan_speed:52,exhaust_fan_speed:45,filter_remaining:78};
      window.run=(extra={},lang='nl')=>{
        const states={...extra};
        for(const [k,v] of Object.entries(values)){
          const id=(k==='bypass_position'?'binary_sensor':'sensor')+'.fan_12_345678_'+k;
          const unit=k.endsWith('temperature')?'°C':k.endsWith('flow')?'m³/h':typeof v==='number'?'%':'';
          states[id]={state:String(v),attributes:{unit_of_measurement:unit}};
        }
        el.hass={states,language:lang};
      };
      el.setConfig({});run();
    }""")
    assert p.evaluate("el.raw") == {}
    assert p.evaluate("el.scale.map(x=>x.temperature)") == [4,8,12,16,20,21,23]
    assert p.evaluate("el.c.labels.background") == '#00885555'
    for dark in [True,False]:
        p.evaluate("d=>el.hass={...el.h,themes:{darkMode:d}}",dark)
        assert p.locator('ha-card').evaluate("e=>getComputedStyle(e).backgroundColor")=="rgba(0, 0, 0, 0)"
        assert abs(float(p.locator('#supply path').first.evaluate("e=>parseFloat(getComputedStyle(e).animationDuration)"))-100/270)<0.0001
        p.wait_for_function("el.img.naturalWidth===1024 && !el.img.hidden")
        assert p.evaluate("el.img.src.startsWith('data:image/png;base64,')")
    assert p.evaluate("el.c.entities.supply_flow")== 'sensor.fan_12_345678_supply_flow'
    assert p.evaluate("el.shadowRoot.querySelectorAll('button:not([hidden])').length")==14
    p.locator("orcon-ventilation-card").screenshot(path="images/preview.png")
    p.evaluate("values.bypass_position='on';run({},'en')")
    assert p.locator('#bypass').is_visible() and not p.locator('#exhaust').is_visible()
    p.wait_for_function("!el.img.hidden")
    p.locator("orcon-ventilation-card").screenshot(path="images/bypass.png")
    assert 'Indoor'  in p.locator('b').first.inner_text()
    p.evaluate("window.extra={'sensor.fan_99_999999_supply_flow':{state:'60',attributes:{}}};run(extra)")
    assert not p.evaluate('!!el.c.entities.supply_flow')
    p.evaluate("""()=>{
      window.editor=el.constructor.getConfigElement();document.body.append(editor);
      editor.hass=el.h;editor.setConfig({});
      editor.addEventListener('config-changed',ev=>el.setConfig(ev.detail.config));
    }""")
    p.locator('select').first.select_option('99_999999')
    assert p.evaluate('el.c.entities.supply_flow')=='sensor.fan_99_999999_supply_flow'
    assert not p.evaluate('!!el.c.entities.exhaust_flow')
    assert p.evaluate('el.raw') == {'unit':'99_999999'}
    p.evaluate("el.setConfig({device_id:'12_345678',labels:{background:'#112233'}})")
    assert p.evaluate('el.c.entities.supply_flow')=='sensor.fan_12_345678_supply_flow'
    assert p.evaluate('el.c.labels.background')=='#112233'
    p.evaluate("el.setConfig({entities:{supply_flow:'sensor.fan_12_345678_supply_flow'}});values.supply_flow=0;run(extra)")
    assert not p.locator('#supply').is_visible()
    assert not errors, errors
    print('OK')
    p.evaluate("""()=>{
      const states={};
      const entities={};
      for(const [suffix,reading,unit] of [
        ['indoor_temp',20.3,'°C'],['outdoor_temp',8.9,'°C'],
        ['supply_temp',20,'°C'],['exhaust_temp',9.8,'°C'],
        ['supply_flow',38.05,'L/s'],['exhaust_flow',38.33,'L/s'],
        ['fan_mode','Auto',''],['remaining_mins',0,'min'],['bypass_position','off','']
      ]){
        const id=(suffix==='bypass_position'?'binary_sensor':'sensor')+'.32_123456_'+suffix;
        states[id]={state:String(reading),attributes:{unit_of_measurement:unit}};
        entities[suffix]=id;
      }
      el.setConfig({});el.hass={states,language:'nl'};
      editor.hass=el.h;
      editor.setConfig({entities:{outdoor_temperature:entities.supply_flow,
        es_ventilatie_vermogen:entities.exhaust_flow,fan_info:entities.supply_temp,
        bypass_mode:entities.outdoor_temp,supply_temperature:'sensor.filter_life'}});
    }""")
    assert p.evaluate("el.c.entities.remaining_time")=='sensor.32_123456_remaining_mins'
    assert p.evaluate("el.c.entities.fan_info")=='sensor.32_123456_fan_mode'
    p.locator('#entities summary').click()
    assert p.get_by_label('Debiet toevoer').get_attribute('name')=='entities.supply_flow'
    assert p.get_by_label('Temp. buiten').get_attribute('name')=='entities.outdoor_temperature'
    p.get_by_text('Herstel oude Nederlandse sensorkoppelingen').click()
    assert p.evaluate("el.c.entities.filter_remaining")=='sensor.filter_life'
    assert p.evaluate("el.c.entities.es_ventilatie_vermogen === undefined")
    for key,reading in [('supply_flow','38.05'),('exhaust_flow','38.33'),('supply_temperature','20'),('outdoor_temperature','8.9'),('fan_info','Auto')]:
        assert reading in p.evaluate("k=>el.badges.find(b=>b.key===k).el.textContent",key)
    assert p.locator('#supply').is_visible() and p.locator('#exhaust').is_visible()
    assert not errors,errors
    print('Dutch editor and legacy mappings OK')
    p.evaluate("""()=>{
      values.supply_flow=180;values.bypass_position='off';values.supply_temperature=20;
      el.setConfig({});run();editor.hass=el.h;editor.setConfig({});
      window.badge=k=>el.badges.find(b=>b.key===k).el;
    }""")
    assert p.evaluate("badge('orcon_optiair_efficiency').textContent")=='Rendement 88,2 %'
    assert p.evaluate("badge('filter_remaining').classList.contains('meter')")
    p.locator('#positions summary').click()
    p.locator('#positions select').first.select_option('supply_flow')
    def change(name,v):
        p.evaluate("""([name,v])=>{
          const input=editor.shadowRoot.querySelector('[name="'+name+'"]');
          input.value=v;input.dispatchEvent(new Event('change'));
        }""",[name,v])
    change('positions.supply_flow.x','26.5')
    change('positions.supply_flow.y','60')
    assert p.evaluate("badge('supply_flow').style.left")=='26.5%'
    assert p.evaluate("badge('supply_flow').style.top")=='60%'
    change('positions.supply_flow.visible','false')
    assert p.evaluate("badge('supply_flow').hidden")
    assert p.locator('#supply').is_visible()
    p.locator('#positions button').click()
    assert p.evaluate("badge('supply_flow').style.left")=='14%'
    p.locator('#positions select').first.select_option('indoor')
    change('positions.indoor.visible','false')
    assert p.locator('b').first.is_hidden()
    change('flow_unit','L/s')
    change('decimals','2')
    assert p.evaluate("badge('supply_flow').textContent")=='50,00 L/s'
    change('temperature_colors.1.color','#123456')
    assert p.evaluate("el.scale[1].color")=='#123456'
    change('filter_bar','false')
    assert not p.evaluate("badge('filter_remaining').classList.contains('meter')")
    p.evaluate("values.bypass_position='on';run()")
    assert p.evaluate("badge('orcon_optiair_efficiency').hidden")
    p.evaluate("values.bypass_position='off';values.indoor_temperature=6;run()")
    assert p.evaluate("badge('orcon_optiair_efficiency').hidden")
    change('entities.supply_flow','sensor.fan_12_345678_indoor_temperature')
    assert p.evaluate("badge('supply_flow').textContent.includes('⚠')")
    assert p.locator('#supply').is_hidden()
    assert p.locator('#entities small').filter(has_text='⚠').count()==1
    assert not errors,errors
    print('Editor, efficiency, readings, positions and warnings OK')
    p.evaluate("""()=>{
      window.days='sensor.fan_32_123456_filter_remaining';
      window.pct='sensor.zolder_fan_32_123456_filter_remaining';
      window.other='sensor.attic_fan_32_654321_filter_remaining';
      window.flowId='sensor.fan_32_123456_supply_flow';
      window.reading=(state,unit)=>({state:String(state),attributes:{unit_of_measurement:unit}});
      const states={[days]:reading(64,'d'),[pct]:reading(78,'%'),[other]:reading(12,'%'),[flowId]:reading(35,'L/s')};
      el.setConfig({});el.hass={states,language:'nl'};
    }""")
    assert p.evaluate("el.c.entities.filter_remaining===pct")
    p.evaluate("""()=>{
      el.setConfig({entities:{filter_remaining:days},filter_style:{width:38,height:9}});
      el.hass={...el.h,entities:Object.fromEntries(Object.keys(el.h.states).map(id=>[id,{device_id:id===other?'B':'A',platform:'ramses_cc'}]))};
    }""")
    assert p.evaluate("badge('filter_remaining').textContent")=='64 d · 78 %'
    assert p.evaluate("getComputedStyle(badge('filter_remaining'),'::after').height")=='9px'
    p.evaluate("el.hass={...el.h,states:{...el.h.states,[pct]:reading(4,'%')}}")
    assert p.evaluate("badge('filter_remaining').style.getPropertyValue('--level')")=='#ff4242'
    p.evaluate("el.hass={...el.h,states:{...el.h.states,[pct]:reading('unavailable','%')}}")
    assert not p.evaluate("badge('filter_remaining').classList.contains('meter')")
    p.evaluate("""()=>{
      let states={...el.h.states};delete states[pct];
      el.hass={...el.h,states};el.setConfig({});
    }""")
    assert p.evaluate("el.c.entities.filter_remaining===days && !el.c.entities.filter_percent")
    p.evaluate("""()=>{
      const id='sensor.attic_filter_remaining_percent';
      el.hass={...el.h,states:{...el.h.states,[id]:reading(86,'%')},entities:{...el.h.entities,[id]:{device_id:'A',platform:'ramses_cc'}}};
    }""")
    assert p.evaluate("badge('filter_remaining').textContent")=='Filter 86 %'
    assert not errors,errors
    print('RAMSES registry, days, percentages and isolation OK')
    p.evaluate("""()=>{
      const states={},entities={};
      const data={indoor_humidity:'%',outdoor_humidity:'%',indoor_temp:'°C',outdoor_temperature:'°C',
        supply_flow:'L/s',exhaust_flow:'m³/h',supply_temperature:'°C',exhaust_temp:'°C',
        supply_fan_speed:'%',exhaust_fan_speed:'%',filter_remaining_percent:'%',remaining_mins:'min',
        fan_info:'',bypass_position:'',bypass_mode:'',tvoc:'ppb',ventilation_power:'W',
        heat_recovery_efficiency:'%',ventilation_demand:''};
      for(const [role,u] of Object.entries(data)){
        const id=(role==='bypass_position'?'binary_sensor':'sensor')+'.attic_fan_32_123456_'+role;
        states[id]=reading(role==='bypass_position'?'off':25,u);
        entities[id]={device_id:'unitA',platform:'ramses_cc'};
      }
      window.vent={states,entities,language:'nl'};
      el.setConfig({});el.hass=vent;
    }""")
    assert p.evaluate("el.badges.every(b=>!!el.c.entities[b.key])")
    p.evaluate("""()=>{
      const id='sensor.attic_fan_32_123456_exhaust_temp';
      editor.setConfig({entities:{supply_temperature:id}});
      editor.hass=vent;
    }""")
    assert 'Temp. afvoer' in p.locator('#entities small').filter(has_text='⚠').first.inner_text()
    p.evaluate("""()=>{
      const states={...vent.states,'sensor.fan_32_654321_supply_flow':reading(100,'m³/h')};
      el.hass={...vent,states};
    }""")
    assert not p.evaluate('!!el.c.entities.supply_flow')
    p.evaluate("el.setConfig({unit:'32_123456'})")
    assert p.evaluate("el.c.entities.supply_flow==='sensor.attic_fan_32_123456_supply_flow'")
    assert not errors,errors
    print('All sensor roles, reversed direction and multiple units OK')
    p.evaluate("""()=>{
      const states={},entities={},full={};
      const data={toevoer:['supply_flow','L/s'],afvoer:['exhaust_flow','L/s'],
       lucht_buiten:['outdoor_temp','°C'],lucht_binnen:['indoor_temp','°C'],
       filterdagen:['filter_remaining','d'],filterrest:['filter_remaining_percent','%']};
      for(const [name,[role,u]] of Object.entries(data)){
       const id='sensor.'+name;
       states[id]=reading(42,u);
       entities[id]={device_id:'my_device',platform:'ramses_cc'};
       full[id]={...entities[id],unique_id:'32:123456-'+role};
      }
      window.calls=0;
      const hass={states,entities,language:'nl',callWS:async q=>{
       if(q.type!=='config/entity_registry/get_entries')return {};
       calls++;return full;
      }};
      el.setConfig({});el.hass=hass;editor.hass=hass;
    }""")
    p.wait_for_function("el.c.entities.filter_remaining==='sensor.filterrest'",timeout=2500)
    assert p.evaluate("el.c.entities.supply_flow==='sensor.toevoer' && el.c.entities.exhaust_flow==='sensor.afvoer'")
    assert p.evaluate("el.c.entities.outdoor_temperature==='sensor.lucht_buiten' && calls===1")
    assert not errors,errors
    print('Translated entity IDs using registry keys OK')
