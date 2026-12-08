import React, { useState } from 'react';
import { Client, type DatabaseObjectResponse, type GetDatabaseResponse, type PageObjectResponse } from "@notionhq/client";
import type { Library } from '../types';

type ImportModalProps = {
  importRef: React.RefObject<HTMLInputElement>
  onCancel: () => void
  onImport: (lib: Partial<Library>) => void
};

export const ImportModal: React.FC<ImportModalProps> = ({ importRef, onCancel, onImport }) => {
  const [url, setUrl] = useState("")

  const notion = new Client({
    auth: "",
    notionVersion: "2026-12-01",
    dangerouslyAllowBrowser: true
  })

  const fetchDatabase: () => Promise<Partial<Library>> = async () => {
    const id = url.substring(url.lastIndexOf("/")+1, url.indexOf("?v"))
    const result: GetDatabaseResponse = await notion.databases.retrieve({database_id: id})

    if ((result as DatabaseObjectResponse).title) {
      const name = (result as DatabaseObjectResponse).title[0].plain_text;

      let deductions: string[] = [];
      // get all data sources under this database
      for (const data of (result as DatabaseObjectResponse).data_sources) {
        // find all pages with a "Name" property
        const queryResult = await notion.dataSources.query({
          data_source_id: data.id,
          result_type: 'page',
          filter_properties: ["Name"],
        })

        for (const { id } of queryResult.results) {
          // actually retrieve the value of that name property
          const page = await notion.pages.retrieve({
            page_id: id,
            filter_properties: ["Name"]
          })
          // explicit any because Notion decided not to export the relevant types
          const prop: any = (page as PageObjectResponse).properties["Name"]
          const title: string = prop["title"][0]["text"]["content"]
          // have to replace newlines since grabbing from notion will convert them to \\n
          const formatted: string = title.replace(/\\n/g, "\n")
          deductions.push(formatted)
        }
      }

      const lib: Partial<Library> = {
        name: name,
        deductions: deductions
      }

      return lib
    }

    return {}
  }

  return (
    <div className='modal-overlay' onClick={onCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className='modal-container'>
          <button className='primary-button' onClick={() => importRef.current?.click()}>
            Import from JSON
          </button>
          <h3>Or</h3>
          <div className="modal-field">
            {/* <label>Fetch from Notion Database</label> */}
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://app.notion.com/p/..."
            />
          </div>
          <button className='primary-button' onClick={async () => {
            const lib: Partial<Library> = await fetchDatabase()
            onImport(lib)
          }}>
            Fetch from Notion Database
          </button>
        </div>
        {/* <button className="secondary-button" onClick={onCancel}>Cancel</button> */}
      </div>
    </div>
  )
}