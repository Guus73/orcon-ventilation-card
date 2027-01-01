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
    assert p.locator('#entities small').count()==1
    assert not errors,errors
    print('Editor, efficiency, readings, positions and warnings OK')
